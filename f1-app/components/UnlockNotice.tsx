import Link from "next/link";
import type { Race } from "@/lib/data";
import {
  SESSION_LABELS,
  formatElapsed,
  formatUnlockTime,
  isUnlockOpen,
  sessionStartMs,
  unlockEndsAt,
  type Unlock,
} from "@/lib/unlocks";

const AMBER = "#f59e0b";

/** Full unlock history for one race. Renders nothing if it was never unlocked. */
export function UnlockNotice({
  race,
  unlocks,
  timezoneName,
  now,
}: {
  race: Race;
  unlocks: Unlock[];
  timezoneName: string;
  now: number;
}) {
  const records = unlocks.filter((u) => u.round === race.r);
  if (records.length === 0) return null;
  const anyOpen = records.some((u) => isUnlockOpen(u, now));

  return (
    <div
      className="mb-6 rounded-xl px-4 py-3"
      style={{ backgroundColor: "rgba(245,158,11,0.08)", border: "1px solid rgba(245,158,11,0.4)" }}
    >
      <p className="text-sm font-bold mb-2" style={{ color: AMBER }}>
        🔓 {anyOpen ? "Predictions are unlocked" : "Predictions were unlocked for this race"}
      </p>
      <ul className="flex flex-col gap-2">
        {records.map((u) => {
          const open = isUnlockOpen(u, now);
          const start = sessionStartMs(race, u.session);
          return (
            <li key={u.id} className="text-xs leading-relaxed" style={{ color: "var(--muted)" }}>
              <span className="font-semibold" style={{ color: "var(--foreground)" }}>
                {SESSION_LABELS[u.session]}
              </span>{" "}
              unlocked {formatUnlockTime(u.openedAt, timezoneName)}
              {start !== null && u.openedAt > start && ` (${formatElapsed(u.openedAt - start)} after it started)`}
              <br />
              {open ? "Open until " : "Locked again "}
              {formatUnlockTime(unlockEndsAt(u), timezoneName)}
              {u.reason && (
                <>
                  <br />
                  Reason: {u.reason}
                </>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Short banner for each session that is open right now. */
export function OpenUnlockBanner({
  races,
  unlocks,
  timezoneName,
  now,
}: {
  races: Race[];
  unlocks: Unlock[];
  timezoneName: string;
  now: number;
}) {
  const open = unlocks.filter((u) => isUnlockOpen(u, now));
  if (open.length === 0) return null;

  return (
    <div className="flex flex-col gap-2 mt-3 max-w-xl">
      {open.map((u) => {
        const race = races.find((r) => r.r === u.round);
        if (!race) return null;
        return (
          <Link
            key={u.id}
            href={`/predictions/race/${u.round}`}
            className="rounded-xl px-4 py-3 text-sm font-semibold"
            style={{ backgroundColor: "rgba(245,158,11,0.14)", border: "1px solid rgba(245,158,11,0.5)", color: AMBER }}
          >
            🔓 {race.name.replace(" Grand Prix", " GP")} {SESSION_LABELS[u.session]} predictions are unlocked until{" "}
            {formatUnlockTime(unlockEndsAt(u), timezoneName)} →
          </Link>
        );
      })}
    </div>
  );
}

export function UnlockedBadge() {
  return (
    <span
      className="text-[9px] px-1 py-px rounded font-bold uppercase tracking-wider"
      style={{ backgroundColor: "rgba(245,158,11,0.15)", color: AMBER, border: "1px solid rgba(245,158,11,0.4)" }}
    >
      🔓 Unlocked
    </span>
  );
}
