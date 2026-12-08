import type { Race, SeasonYear } from "./data";

// Pure lock/unlock logic. Predictions lock when their session starts; an admin
// can reopen a locked session for a limited time, and every reopening is kept in
// the race_unlocks log (see lib/unlockStorage) for all players to see.

export type SessionKey = "sprintQual" | "sprint" | "qual" | "race";

export const SESSION_LABELS: Record<SessionKey, string> = {
  sprintQual: "Sprint Qualifying",
  sprint: "Sprint Race",
  qual: "Qualifying",
  race: "Race",
};

export interface Unlock {
  id: string;
  season: SeasonYear;
  round: number;
  session: SessionKey;
  /** Server time the unlock was opened (ms since epoch). */
  openedAt: number;
  durationMinutes: number;
  /** Server time an admin locked it again early, or null. */
  closedAt: number | null;
  reason: string | null;
}

/** The sessions a race weekend has, in the order they run. */
export function raceSessions(race: Race): SessionKey[] {
  return race.sprint ? ["sprintQual", "sprint", "qual", "race"] : ["qual", "race"];
}

/** When a session starts, which is when its predictions lock. */
export function sessionStartMs(race: Race, session: SessionKey): number | null {
  const utc = {
    sprintQual: race.sprintQualifyingUtc,
    sprint: race.sprintStartUtc,
    qual: race.qualifyingUtc,
    race: race.startUtc,
  }[session];
  return utc ? new Date(utc).getTime() : null;
}

/** When an unlock stops (or stopped) allowing edits. */
export function unlockEndsAt(unlock: Unlock): number {
  const expiresAt = unlock.openedAt + unlock.durationMinutes * 60_000;
  return unlock.closedAt === null ? expiresAt : Math.min(expiresAt, unlock.closedAt);
}

export function isUnlockOpen(unlock: Unlock, now: number): boolean {
  return now < unlockEndsAt(unlock);
}

/** `unlocks` may span many rounds; only this race's records count. */
export function isSessionLocked(
  race: Race,
  session: SessionKey,
  unlocks: Unlock[],
  now: number
): boolean {
  const start = sessionStartMs(race, session);
  if (start === null || start >= now) return false;
  return !unlocks.some(
    (u) => u.round === race.r && u.session === session && isUnlockOpen(u, now)
  );
}

export function formatUnlockTime(ms: number, timezoneName: string = "UTC"): string {
  return new Date(ms).toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
    timeZone: timezoneName,
  });
}

export function formatElapsed(ms: number): string {
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 1) return "less than a minute";
  const d = Math.floor(minutes / 1440);
  const h = Math.floor((minutes % 1440) / 60);
  const m = minutes % 60;
  if (d > 0) return h ? `${d}d ${h}h` : `${d}d`;
  if (h > 0) return m ? `${h}h ${m}m` : `${h}h`;
  return `${m}m`;
}
