import { getAdminDb } from "@/lib/firebase/admin";
import type {
  ClassificationEntry,
  ClassificationSession,
  RaceClassification,
} from "./types";
import { ACTIVE_SEASON, seasonDocPrefix, toSeasonYear, type SeasonYear } from "./data";

function classificationDocId(
  round: number,
  session: ClassificationSession,
  season: SeasonYear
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

export async function adminLoadAllClassifications(
  season: SeasonYear = ACTIVE_SEASON
): Promise<RaceClassification[]> {
  const snap = await getAdminDb().collection("race_classifications").get();
  return snap.docs
    .filter((d) => toSeasonYear((d.data() as Record<string, unknown>).season) === season)
    .map((d) => {
      const data = d.data() as Record<string, unknown>;
      const parts = d.id.split("_");
      const round =
        typeof data.round === "number" ? data.round : parseInt(parts[parts.length - 2] ?? "0", 10);
      const session: ClassificationSession =
        data.session === "sprint" || parts[parts.length - 1] === "sprint" ? "sprint" : "race";
      return dbRowToClassification(data, round, session);
    })
    .sort((a, b) => a.round - b.round);
}

export async function adminSaveClassification(
  classification: RaceClassification,
  manuallyOverridden = false,
  season: SeasonYear = ACTIVE_SEASON
): Promise<void> {
  await getAdminDb()
    .collection("race_classifications")
    .doc(classificationDocId(classification.round, classification.session, season))
    .set(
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
