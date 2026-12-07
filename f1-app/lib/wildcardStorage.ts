import type { Firestore } from "firebase/firestore";
import {
  doc,
  collection,
  query,
  where,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
} from "firebase/firestore";
import type { RaceWildcard, WildcardPrediction, WildcardQuestionType } from "./types";
import { ACTIVE_SEASON, type SeasonYear } from "./data";

// Wildcard ids are Firestore auto-ids (globally unique across seasons), so the
// pick doc id stays {userId}_{wildcardId}. A `season` field is still stored on
// both the wildcard and the pick so queries can be scoped per season.
function wcPickDocId(userId: string, wildcardId: string): string {
  return `${userId}_${wildcardId}`;
}

function dbRowToWildcard(id: string, row: Record<string, unknown>): RaceWildcard {
  return {
    id,
    round: row.round as number,
    question: row.question as string,
    questionType: row.question_type as WildcardQuestionType,
    options: (row.options as { id: string; name: string }[] | null) ?? null,
    points: row.points as number,
    correctAnswer: (row.correct_answer as string | null) ?? null,
    displayOrder: row.display_order as number,
    tolerance: (row.tolerance as number | null) ?? null,
    unit: (row.unit as string | null) ?? null,
    maxPicks: (row.max_picks as number | null) ?? null,
  };
}

export async function loadWildcards(
  round: number,
  db: Firestore,
  season: SeasonYear = ACTIVE_SEASON
): Promise<RaceWildcard[]> {
  // Scoped by season + round. Sorted in memory to avoid a composite index.
  const q = query(
    collection(db, "race_wildcards"),
    where("season", "==", season),
    where("round", "==", round)
  );
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => dbRowToWildcard(d.id, d.data() as Record<string, unknown>))
    .sort((a, b) => a.displayOrder - b.displayOrder);
}

export async function loadWildcardPredictions(
  userId: string,
  round: number,
  db: Firestore,
  season: SeasonYear = ACTIVE_SEASON
): Promise<WildcardPrediction[]> {
  const picksSnap = await getDocs(
    query(
      collection(db, "wildcard_picks"),
      where("user_id", "==", userId),
      where("season", "==", season),
      where("round", "==", round)
    )
  );
  const out: WildcardPrediction[] = [];
  picksSnap.forEach((d) => {
    const row = d.data();
    out.push({
      wildcardId: row.wildcard_id as string,
      pickValue: row.pick_value as string,
      boosted: row.boosted as boolean,
    });
  });
  return out;
}

export async function saveWildcardPick(
  userId: string,
  wildcardId: string,
  pickValue: string,
  boosted: boolean,
  round: number,
  db: Firestore,
  season: SeasonYear = ACTIVE_SEASON
): Promise<void> {
  const ref = doc(db, "wildcard_picks", wcPickDocId(userId, wildcardId));
  await setDoc(ref, {
    user_id: userId,
    wildcard_id: wildcardId,
    season,
    round,
    pick_value: pickValue,
    boosted,
  });
}

export async function deleteWildcardPick(
  userId: string,
  wildcardId: string,
  db: Firestore
): Promise<void> {
  await deleteDoc(doc(db, "wildcard_picks", wcPickDocId(userId, wildcardId)));
}

export async function createWildcard(
  round: number,
  data: {
    question: string;
    questionType: WildcardQuestionType;
    options?: { id: string; name: string }[] | null;
    points?: number;
    displayOrder?: number;
    tolerance?: number | null;
    unit?: string | null;
    maxPicks?: number | null;
  },
  db: Firestore,
  season: SeasonYear = ACTIVE_SEASON
): Promise<RaceWildcard> {
  const ref = await addDoc(collection(db, "race_wildcards"), {
    season,
    round,
    question: data.question,
    question_type: data.questionType,
    options: data.options ?? null,
    points: data.points ?? 10,
    display_order: data.displayOrder ?? 0,
    correct_answer: null,
    tolerance: data.tolerance ?? null,
    unit: data.unit ?? null,
    max_picks: data.maxPicks ?? null,
    created_at: new Date().toISOString(),
  });
  return {
    id: ref.id,
    round,
    question: data.question,
    questionType: data.questionType,
    options: data.options ?? null,
    points: data.points ?? 10,
    correctAnswer: null,
    displayOrder: data.displayOrder ?? 0,
    tolerance: data.tolerance ?? null,
    unit: data.unit ?? null,
    maxPicks: data.maxPicks ?? null,
  };
}

export async function updateWildcard(
  id: string,
  updates: {
    question?: string;
    questionType?: WildcardQuestionType;
    options?: { id: string; name: string }[] | null;
    points?: number;
    correctAnswer?: string | null;
    displayOrder?: number;
    tolerance?: number | null;
    unit?: string | null;
    maxPicks?: number | null;
  },
  db: Firestore
): Promise<void> {
  const payload: Record<string, unknown> = {};
  if (updates.question !== undefined) payload.question = updates.question;
  if (updates.questionType !== undefined) payload.question_type = updates.questionType;
  if (updates.options !== undefined) payload.options = updates.options;
  if (updates.points !== undefined) payload.points = updates.points;
  if (updates.correctAnswer !== undefined) payload.correct_answer = updates.correctAnswer;
  if (updates.displayOrder !== undefined) payload.display_order = updates.displayOrder;
  if (updates.tolerance !== undefined) payload.tolerance = updates.tolerance;
  if (updates.unit !== undefined) payload.unit = updates.unit;
  if (updates.maxPicks !== undefined) payload.max_picks = updates.maxPicks;
  await updateDoc(doc(db, "race_wildcards", id), payload);
}

export async function deleteWildcard(id: string, db: Firestore): Promise<void> {
  await deleteDoc(doc(db, "race_wildcards", id));
}
