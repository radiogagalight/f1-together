"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

/** Lights-out for the 2027 season opener — Bahrain Grand Prix, Sun 14 Mar 2027. */
export const SEASON_2027_OPENER = {
  name: "Bahrain Grand Prix",
  circuit: "Bahrain International Circuit",
  flag: "🇧🇭",
  startUtc: "2027-03-14T15:00:00Z",
  dateLabel: "14 March 2027",
};

const GOLD = "oklch(0.82 0.14 85)";
const GOLD_BRIGHT = "oklch(0.92 0.15 90)";
const CONFETTI_COLORS = ["#e10600", "#ffffff", GOLD, "#c0c0c0"] as const;

/** Deterministic pseudo-random so every piece is stable across renders */
function rand(seed: number) {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

const CONFETTI = Array.from({ length: 56 }, (_, i) => ({
  left: rand(i) * 100,
  delay: rand(i + 100) * 1.2,
  dur: 2.8 + rand(i + 200) * 2.0,
  drift: (rand(i + 300) - 0.5) * 180,
  spin: 360 + rand(i + 400) * 720,
  w: 6 + rand(i + 500) * 5,
  h: 9 + rand(i + 600) * 7,
  color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
  round: i % 5 === 0,
}));

/** One-shot confetti burst over the page; hidden for reduced motion via CSS. */
function ConfettiBurst() {
  const [show, setShow] = useState(true);
  useEffect(() => {
    const id = setTimeout(() => setShow(false), 6000);
    return () => clearTimeout(id);
  }, []);
  if (!show) return null;
  return (
    <div aria-hidden className="bday-confetti fixed inset-0 pointer-events-none overflow-hidden" style={{ zIndex: 60 }}>
      {CONFETTI.map((c, i) => (
        <span
          key={i}
          style={{
            position: "absolute",
            top: "-20px",
            left: `${c.left}%`,
            width: `${c.w}px`,
            height: `${c.round ? c.w : c.h}px`,
            borderRadius: c.round ? "50%" : "1px",
            backgroundColor: c.color,
            ["--drift" as string]: `${c.drift}px`,
            ["--spin" as string]: `${c.spin}deg`,
            animation: `confetti-fall ${c.dur}s cubic-bezier(0.25, 0.6, 0.5, 1) ${c.delay}s forwards`,
          }}
        />
      ))}
    </div>
  );
}

const CHEQUER = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16'%3E%3Crect width='16' height='16' fill='%23fff'/%3E%3Crect width='8' height='8' fill='%23111'/%3E%3Crect x='8' y='8' width='8' height='8' fill='%23111'/%3E%3C/svg%3E")`;

/**
 * Full-width celebratory hero shown on the home page once the 2026 season has
 * wrapped. Replaces the next-race hero and counts down to the 2027 opener.
 */
export default function SeasonWrapOverlay() {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const targetMs = Math.max(0, new Date(SEASON_2027_OPENER.startUtc).getTime() - now);
  const started = targetMs <= 0;

  const days = Math.floor(targetMs / 86_400_000);
  const hours = Math.floor((targetMs % 86_400_000) / 3_600_000);
  const minutes = Math.floor((targetMs % 3_600_000) / 60_000);
  const seconds = Math.floor((targetMs % 60_000) / 1_000);
  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <>
      <style>{`
        @keyframes wrap-shine {
          0%   { background-position: -200% center; }
          100% { background-position: 200% center; }
        }
        @keyframes wrap-float {
          0%, 100% { transform: translateY(0); }
          50%      { transform: translateY(-6px); }
        }
      `}</style>

      <ConfettiBurst />

      <div
        className="relative rounded-xl overflow-hidden min-h-[360px] md:min-h-[520px] flex flex-col"
        style={{
          border: "1px solid oklch(0.82 0.14 85 / 0.35)",
          boxShadow: "0 0 48px oklch(0.6 0.16 60 / 0.22)",
          background:
            "linear-gradient(145deg, rgba(20,16,4,0.96) 0%, rgba(14,12,18,0.98) 55%, rgba(8,8,16,1) 100%)",
        }}
      >
        {/* chequered top edge */}
        <div
          aria-hidden
          className="shrink-0"
          style={{ height: 10, backgroundImage: CHEQUER, backgroundSize: "16px 16px", opacity: 0.9 }}
        />

        {/* soft gold glow */}
        <div
          aria-hidden
          style={{
            position: "absolute",
            top: "-30%",
            left: "50%",
            transform: "translateX(-50%)",
            width: "140%",
            height: "70%",
            background: "radial-gradient(ellipse at center, oklch(0.75 0.16 70 / 0.22) 0%, transparent 70%)",
            pointerEvents: "none",
          }}
        />

        <div className="relative z-10 flex flex-col justify-between flex-1 p-5 md:p-8">
          {/* Top badge */}
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase px-2.5 py-1 rounded-full"
              style={{
                letterSpacing: "0.18em",
                backgroundColor: "rgba(0,0,0,0.4)",
                color: GOLD,
                border: "1px solid oklch(0.82 0.14 85 / 0.45)",
                fontFamily: "var(--font-orbitron)",
              }}
            >
              🏁 Season Complete
            </span>
          </div>

          {/* Headline */}
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest mb-1" style={{ color: "rgba(255,255,255,0.4)" }}>
              2026 World Championship
            </p>
            <h2
              className="font-black leading-none mb-2"
              style={{ fontFamily: "var(--font-orbitron)", textShadow: "0 2px 16px rgba(0,0,0,0.9)" }}
            >
              <span
                className="block text-4xl md:text-5xl"
                style={{
                  background: `linear-gradient(100deg, #ffffff 0%, #ffffff 42%, ${GOLD_BRIGHT} 50%, #ffffff 58%, #ffffff 100%)`,
                  backgroundSize: "220% auto",
                  WebkitBackgroundClip: "text",
                  backgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  filter: "drop-shadow(0 2px 10px rgba(0,0,0,0.95)) drop-shadow(0 0 2px rgba(0,0,0,0.8))",
                  animation: "wrap-shine 5s linear infinite",
                }}
              >
                That&apos;s a Wrap!
              </span>
              <span className="block text-base md:text-lg mt-1" style={{ color: "rgba(255,255,255,0.5)" }}>
                23 races. Checkered flag flown.
              </span>
            </h2>
            <p className="mb-5 max-w-[42ch]" style={{ fontSize: "13px", fontWeight: 500, lineHeight: 1.5, color: "rgba(255,255,255,0.6)" }}>
              Grazie to everyone who backed the grid all year. The 2026 season is
              in the books — now the long wait for lights out on 2027 begins.
            </p>

            {/* Countdown to 2027 */}
            {started ? (
              <p className="text-sm font-bold mb-5" style={{ color: GOLD }}>
                The 2027 season is underway! 🏎️
              </p>
            ) : (
              <div className="mb-5">
                <p className="text-xs font-bold uppercase tracking-widest mb-1.5" style={{ color: "rgba(255,255,255,0.35)" }}>
                  Until the 2027 season opener
                </p>
                <div className="flex gap-4 md:gap-5">
                  {[
                    { v: days, u: "Days" },
                    { v: hours, u: "Hrs" },
                    { v: minutes, u: "Mins" },
                    { v: seconds, u: "Secs" },
                  ].map(({ v, u }) => (
                    <div key={u} className="flex flex-col">
                      <span
                        style={{
                          fontSize: "2.25rem",
                          fontWeight: 900,
                          fontVariantNumeric: "tabular-nums",
                          lineHeight: 1,
                          color: "#ffffff",
                          textShadow: `0 0 18px oklch(0.82 0.14 85 / 0.4)`,
                        }}
                      >
                        {u === "Days" ? v : pad(v)}
                      </span>
                      <span className="text-[11px] font-bold uppercase tracking-widest mt-1" style={{ color: "rgba(255,255,255,0.35)" }}>
                        {u}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Opener card */}
            <div
              className="mb-5 inline-flex items-center gap-3 px-4 py-2.5 rounded-lg"
              style={{ backgroundColor: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)" }}
            >
              <span style={{ fontSize: "26px", lineHeight: 1 }}>{SEASON_2027_OPENER.flag}</span>
              <div className="flex flex-col">
                <span className="text-[10px] font-bold uppercase tracking-widest" style={{ color: "rgba(255,255,255,0.35)" }}>
                  Round 1 · 2027
                </span>
                <span className="text-sm font-bold" style={{ color: "#fff" }}>
                  {SEASON_2027_OPENER.name}
                </span>
                <span className="text-xs" style={{ color: "rgba(255,255,255,0.45)" }}>
                  {SEASON_2027_OPENER.circuit} · {SEASON_2027_OPENER.dateLabel}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                href="/standings"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg text-base font-bold"
                style={{ backgroundColor: "var(--f1-red)", color: "#ffffff", boxShadow: "0 0 24px rgba(225,6,0,0.45)" }}
              >
                Review the season →
              </Link>
              <Link
                href="/results"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-lg text-base font-bold"
                style={{
                  backgroundColor: "rgba(255,255,255,0.06)",
                  color: "rgba(255,255,255,0.85)",
                  border: "1px solid rgba(255,255,255,0.14)",
                }}
              >
                Final results
              </Link>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
