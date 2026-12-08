import type { Firestore } from "firebase/firestore";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
} from "firebase/firestore";
import type {
  ClassificationEntry,
  ClassificationSession,
  RaceClassification,
} from "./types";
import { ACTIVE_SEASON, seasonDocPrefix, toSeasonYear, type SeasonYear } from "./data";

export function classificationDocId(
  round: number,
  session: ClassificationSession,
  season: SeasonYear = ACTIVE_SEASON
): string {
  return `${seasonDocPrefix(season)}${round}_${session}`;
}

function parseEntries(raw: unknown): ClassificationEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((row) => {
      if (!row || typeof row !== "object") return null;
      const r = row as Record<string, unknown>;
      const driverId = typeof r.driverId === "string" ? r.driverId : null;
      const position = typeof r.position === "number" ? r.position : null;
      if (!driverId || position == null) return null;
      return {
        position,
        driverId,
        pointsAwarded: typeof r.pointsAwarded === "number" ? r.pointsAwarded : 0,
        status:
          r.status === "dnf" ||
          r.status === "dns" ||
          r.status === "dsq" ||
          r.status === "classified" ||
          r.status === "unknown"
            ? r.status
            : "classified",
      } satisfies ClassificationEntry;
    })
    .filter((e): e is ClassificationEntry => e != null)
    .sort((a, b) => a.position - b.position);
}

function dbRowToClassification(
  row: Record<string, unknown>,
  fallbackRound: number,
  fallbackSession: ClassificationSession
): RaceClassification {
  const session =
    row.session === "sprint" || row.session === "race"
      ? row.session
      : fallbackSession;
  return {
    round: typeof row.round === "number" ? row.round : fallbackRound,
    session,
    entries: parseEntries(row.entries),
    incomplete: Boolean(row.incomplete),
    fetchedAt: (row.fetched_at as string | null) ?? null,
    manuallyOverridden: Boolean(row.manually_overridden),
    updatedAt: (row.updated_at as string) ?? new Date().toISOString(),
  };
}

export async function loadClassification(
  round: number,
  session: ClassificationSession,
  db: Firestore,
  season: SeasonYear = ACTIVE_SEASON
): Promise<RaceClassification | null> {
  const ref = doc(db, "race_classifications", classificationDocId(round, session, season));
  const snap = await getDoc(ref);
  if (!snap.exists()) return null;
  return dbRowToClassification(snap.data() as Record<string, unknown>, round, session);
}

export async function loadAllClassifications(
  db: Firestore,
  season: SeasonYear = ACTIVE_SEASON
): Promise<RaceClassification[]> {
  // Scans the whole collection and filters by season in memory so legacy docs
  // written before the season field existed still resolve (treated as 2026).
  const snap = await getDocs(collection(db, "race_classifications"));
  return snap.docs
    .filter((d) => toSeasonYear((d.data() as Record<string, unknown>).season) === season)
    .map((d) => {
      const data = d.data() as Record<string, unknown>;
      // Doc id is `${season}_${round}_${session}`; session is the last segment.
      const parts = d.id.split("_");
      const round =
        typeof data.round === "number" ? data.round : parseInt(parts[parts.length - 2] ?? "0", 10);
      const session: ClassificationSession =
        data.session === "sprint" || parts[parts.length - 1] === "sprint" ? "sprint" : "race";
      return dbRowToClassification(data, round, session);
    })
    .sort((a, b) => a.round - b.round);
}

export async function saveClassification(
  classification: RaceClassification,
  db: Firestore,
  manuallyOverridden = false,
  season: SeasonYear = ACTIVE_SEASON
): Promise<void> {
  const ref = doc(
    db,
    "race_classifications",
    classificationDocId(classification.round, classification.session, season)
  );
  await setDoc(
    ref,
    {
      season,
      round: classification.round,
      session: classification.session,
      entries: classification.entries,
      incomplete: classification.incomplete,
      fetched_at: classification.fetchedAt,
      manually_overridden: manuallyOverridden,
      updated_at: new Date().toISOString(),
    },
    { merge: true }
  );
}
