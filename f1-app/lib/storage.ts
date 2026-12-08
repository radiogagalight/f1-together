import type { Firestore } from "firebase/firestore";
import { doc, getDoc, setDoc, deleteDoc } from "firebase/firestore";
import type { SeasonPredictions } from "./types";
import { ACTIVE_SEASON, seasonDocPrefix, type SeasonYear } from "./data";

/** season_picks doc id, namespaced per season so seasons never overwrite each other. */
function seasonPickDocId(userId: string, season: SeasonYear): string {
  return `${seasonDocPrefix(season)}${userId}`;
}

const DEFAULT_PREDICTIONS: SeasonPredictions = {
  wdcWinner: null,
  wccWinner: null,
  mostWins: null,
  mostPoles: null,
  mostPodiums: null,
  mostDnfsDriver: null,
  mostDnfsConstructor: null,
};

const KEY_MAP: Record<keyof SeasonPredictions, string> = {
  wdcWinner: "wdc_winner",
  wccWinner: "wcc_winner",
  mostWins: "most_wins",
  mostPoles: "most_poles",
  mostPodiums: "most_podiums",
  mostDnfsDriver: "most_dnfs_driver",
  mostDnfsConstructor: "most_dnfs_constructor",
};

function dbRowToPredictions(row: Record<string, string | null>): SeasonPredictions {
  return {
    wdcWinner: row.wdc_winner ?? null,
    wccWinner: row.wcc_winner ?? null,
    mostWins: row.most_wins ?? null,
    mostPoles: row.most_poles ?? null,
    mostPodiums: row.most_podiums ?? null,
    mostDnfsDriver: row.most_dnfs_driver ?? null,
    mostDnfsConstructor: row.most_dnfs_constructor ?? null,
  };
}

export async function loadPredictions(
  userId: string,
  db: Firestore,
  season: SeasonYear = ACTIVE_SEASON
): Promise<SeasonPredictions> {
  const ref = doc(db, "season_picks", seasonPickDocId(userId, season));
  const snap = await getDoc(ref);
  if (!snap.exists()) return { ...DEFAULT_PREDICTIONS };
  return dbRowToPredictions(snap.data() as Record<string, string | null>);
}

export async function savePrediction(
  userId: string,
  key: keyof SeasonPredictions,
  value: string | null,
  db: Firestore,
  season: SeasonYear = ACTIVE_SEASON
): Promise<void> {
  const column = KEY_MAP[key];
  const ref = doc(db, "season_picks", seasonPickDocId(userId, season));
  await setDoc(
    ref,
    {
      user_id: userId,
      season,
      [column]: value,
      updated_at: new Date().toISOString(),
    },
    { merge: true }
  );
}

export async function clearPredictions(
  userId: string,
  db: Firestore,
  season: SeasonYear = ACTIVE_SEASON
): Promise<void> {
  await deleteDoc(doc(db, "season_picks", seasonPickDocId(userId, season)));
}
