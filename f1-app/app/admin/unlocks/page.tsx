"use client";

import { useEffect, useRef, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { useAuth } from "@/components/AuthProvider";
import { UnlockNotice } from "@/components/UnlockNotice";
import { useNow } from "@/hooks/useNow";
import { useUnlocks } from "@/hooks/useUnlocks";
import { checkIsAdminUser } from "@/lib/adminAccess";
import { ACTIVE_SEASON, RACES } from "@/lib/data";
import { getDb } from "@/lib/firebase/db";
import { closeUnlock, createUnlock } from "@/lib/unlockStorage";
import {
  SESSION_LABELS,
  formatUnlockTime,
  isUnlockOpen,
  raceSessions,
  sessionStartMs,
  unlockEndsAt,
  type SessionKey,
} from "@/lib/unlocks";

const DURATIONS = [
  { label: "15 min", minutes: 15 },
  { label: "30 min", minutes: 30 },
  { label: "1 hour", minutes: 60 },
  { label: "24 hours", minutes: 1440 },
];

// Matches the limit in firestore.rules.
const MAX_MINUTES = 10080;

/** The latest round with a locked session, else the opener. */
function defaultRound(): number {
  const now = Date.now();
  const started = RACES.filter((r) =>
    raceSessions(r).some((s) => (sessionStartMs(r, s) ?? Infinity) < now)
  );
  return started.length ? started[started.length - 1].r : RACES[0].r;
}

export default function AdminUnlocksPage() {
  const { user, authReady, timezoneName } = useAuth();
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const [selectedRound, setSelectedRound] = useState(defaultRound);
  const [duration, setDuration] = useState<number | "custom">(30);
  const [customMinutes, setCustomMinutes] = useState("");
  const [reason, setReason] = useState("");
  const [confirming, setConfirming] = useState<SessionKey | null>(null);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const now = useNow(1_000);
  const { unlocks, error: logError } = useUnlocks(ACTIVE_SEASON);
  const selectedPillRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!user) return;
    void getDoc(doc(getDb(), "profiles", user.uid)).then((snap) => {
      setIsAdmin(checkIsAdminUser(user, snap.data()?.is_admin === true));
    });
  }, [user]);

  useEffect(() => {
    selectedPillRef.current?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [isAdmin]);

  if (!authReady || (user && isAdmin === null)) {
    return (
      <div className="max-w-lg mx-auto px-4 pt-10 text-center" style={{ color: "var(--muted)" }}>
        Checking access…
      </div>
    );
  }

  if (!user || !isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-4 pt-10 text-center">
        <p className="text-lg font-bold" style={{ color: "#e10600" }}>Not authorised</p>
        <p className="text-sm mt-2" style={{ color: "var(--muted)" }}>This page is for admins only.</p>
      </div>
    );
  }

  const race = RACES.find((r) => r.r === selectedRound) ?? RACES[0];
  const minutes = duration === "custom" ? Number(customMinutes) : duration;
  const validMinutes = Number.isInteger(minutes) && minutes > 0 && minutes <= MAX_MINUTES;

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setErrorMsg(null);
    try {
      await action();
      setConfirming(null);
    } catch (error) {
      console.error("[admin/unlocks] write failed", error);
      setErrorMsg("That didn't save. Check that the latest Firestore rules are deployed.");
    }
    setBusy(false);
  }

  function handleUnlock(session: SessionKey) {
    void run(async () => {
      await createUnlock(
        {
          season: ACTIVE_SEASON,
          round: race.r,
          session,
          durationMinutes: minutes,
          reason: reason.trim() || null,
          userId: user!.uid,
        },
        getDb()
      );
      setReason("");
    });
  }

  function handleLockNow(ids: string[]) {
    void run(async () => {
      await Promise.all(ids.map((id) => closeUnlock(id, getDb())));
    });
  }

  const fieldStyle = {
    minHeight: "44px",
    borderColor: "var(--border)",
    backgroundColor: "var(--surface)",
    color: "var(--foreground)",
  };

  return (
    <div className="max-w-lg mx-auto px-4 pt-6 pb-28">
      <div className="mb-5">
        <div className="flex items-center gap-2 mb-1">
          <span className="inline-block h-1 w-8 rounded-full" style={{ backgroundColor: "#e10600" }} />
          <span className="text-xs font-bold uppercase tracking-widest" style={{ color: "var(--muted)" }}>
            Admin
          </span>
        </div>
        <h1 className="text-2xl font-bold" style={{ color: "var(--foreground)" }}>Unlock Predictions</h1>
        <p className="text-sm mt-1" style={{ color: "var(--muted)" }}>
          An unlock reopens picks for every player. Each one is logged with its time, and everyone can see it.
        </p>
      </div>

      {/* Round picker */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-4" style={{ scrollbarWidth: "none" }}>
        {RACES.map((r) => (
          <button
            key={r.r}
            ref={selectedRound === r.r ? selectedPillRef : undefined}
            onClick={() => { setSelectedRound(r.r); setConfirming(null); setErrorMsg(null); }}
            className="shrink-0 px-3 py-1.5 text-xs font-semibold rounded-full"
            style={{
              backgroundColor: selectedRound === r.r ? "#e10600" : "var(--surface)",
              color: selectedRound === r.r ? "#fff" : "var(--muted)",
              border: "1px solid var(--border)",
            }}
          >
            R{r.r}
          </button>
        ))}
      </div>

      <h2 className="text-base font-bold mb-4" style={{ color: "var(--foreground)" }}>
        {race.flag} {race.name}
      </h2>

      {/* Duration + reason */}
      <p className="text-xs font-bold uppercase tracking-widest mb-2" style={{ color: "var(--muted)" }}>
        Unlock for
      </p>
      <div className="flex flex-wrap gap-2 mb-2">
        {[...DURATIONS, { label: "Custom", minutes: "custom" as const }].map((d) => (
          <button
            key={d.label}
            onClick={() => { setDuration(d.minutes); setConfirming(null); }}
            className="px-3 py-2 text-xs font-semibold rounded-lg"
            style={{
              backgroundColor: duration === d.minutes ? "#e10600" : "var(--surface)",
              color: duration === d.minutes ? "#fff" : "var(--muted)",
              border: "1px solid var(--border)",
            }}
          >
            {d.label}
          </button>
        ))}
      </div>
      {duration === "custom" && (
        <input
          type="number"
          min={1}
          max={MAX_MINUTES}
          inputMode="numeric"
          aria-label="Custom duration in minutes"
          placeholder={`Minutes (1–${MAX_MINUTES})`}
          value={customMinutes}
          onChange={(e) => { setCustomMinutes(e.target.value); setConfirming(null); }}
          className="w-full rounded-lg border px-3 text-sm mb-2"
          style={fieldStyle}
        />
      )}
      <input
        type="text"
        maxLength={200}
        aria-label="Reason (optional)"
        placeholder="Reason (optional, shown to everyone)"
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        className="w-full rounded-lg border px-3 text-sm mb-5"
        style={fieldStyle}
      />

      {logError && (
        <p className="text-sm mb-3" style={{ color: "#ef4444" }}>
          Couldn&apos;t read the unlock log. Check that the latest Firestore rules are deployed.
        </p>
      )}
      {errorMsg && <p className="text-sm mb-3" style={{ color: "#ef4444" }}>{errorMsg}</p>}

      {/* Sessions */}
      <div className="flex flex-col gap-2 mb-6">
        {raceSessions(race).map((session) => {
          const start = sessionStartMs(race, session);
          const started = start !== null && start < now;
          const open = unlocks.filter(
            (u) => u.round === race.r && u.session === session && isUnlockOpen(u, now)
          );
          const status =
            open.length > 0
              ? `Unlocked until ${formatUnlockTime(Math.max(...open.map(unlockEndsAt)), timezoneName)}`
              : started
                ? "Locked"
                : start !== null
                  ? `Open — locks ${formatUnlockTime(start, timezoneName)}`
                  : "No start time set";

          return (
            <div
              key={session}
              className="rounded-xl border p-3"
              style={{ borderColor: "var(--border)", backgroundColor: "var(--surface)" }}
            >
              <div className="flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold" style={{ color: "var(--foreground)" }}>
                    {SESSION_LABELS[session]}
                  </p>
                  <p className="text-xs mt-0.5" style={{ color: open.length ? "#f59e0b" : "var(--muted)" }}>
                    {status}
                  </p>
                </div>
                {open.length > 0 ? (
                  <button
                    disabled={busy}
                    onClick={() => handleLockNow(open.map((u) => u.id))}
                    className="shrink-0 rounded-lg px-3 py-2 text-xs font-bold disabled:opacity-50"
                    style={{ border: "1px solid var(--border)", color: "var(--foreground)" }}
                  >
                    Lock now
                  </button>
                ) : started && confirming !== session ? (
                  <button
                    disabled={!validMinutes || busy || logError}
                    onClick={() => setConfirming(session)}
                    className="shrink-0 rounded-lg px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
                    style={{ backgroundColor: "#e10600" }}
                  >
                    Unlock
                  </button>
                ) : null}
              </div>

              {confirming === session && open.length === 0 && (
                <div className="mt-3 pt-3" style={{ borderTop: "1px solid var(--border)" }}>
                  <p className="text-xs mb-2" style={{ color: "var(--muted)" }}>
                    Unlock {SESSION_LABELS[session]} for {minutes} minutes? The record can&apos;t be deleted.
                  </p>
                  <div className="flex gap-2">
                    <button
                      disabled={!validMinutes || busy}
                      onClick={() => handleUnlock(session)}
                      className="flex-1 rounded-lg px-3 py-2 text-xs font-bold text-white disabled:opacity-50"
                      style={{ backgroundColor: "#e10600" }}
                    >
                      {busy ? "Unlocking…" : "Confirm unlock"}
                    </button>
                    <button
                      onClick={() => setConfirming(null)}
                      className="flex-1 rounded-lg px-3 py-2 text-xs font-bold"
                      style={{ border: "1px solid var(--border)", color: "var(--muted)" }}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <UnlockNotice race={race} unlocks={unlocks} timezoneName={timezoneName} now={now} />
    </div>
  );
}
