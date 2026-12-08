import type { Firestore, Timestamp } from "firebase/firestore";
import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import type { SeasonYear } from "./data";
import type { SessionKey, Unlock } from "./unlocks";

// race_unlocks is an append-only log: firestore.rules lets an admin add a record
// and close it early, and nothing else. Timestamps are set by the server.

/** Live view of a season's unlock log, newest first. Returns an unsubscribe. */
export function subscribeUnlocks(
  season: SeasonYear,
  db: Firestore,
  onChange: (unlocks: Unlock[]) => void,
  onError: (error: Error) => void
): () => void {
  const q = query(collection(db, "race_unlocks"), where("season", "==", season));
  return onSnapshot(
    q,
    (snap) => {
      const unlocks = snap.docs.map((d): Unlock => {
        // "estimate" fills in server timestamps still in flight on this device.
        const row = d.data({ serverTimestamps: "estimate" });
        return {
          id: d.id,
          season: row.season as SeasonYear,
          round: row.round as number,
          session: row.session as SessionKey,
          openedAt: (row.opened_at as Timestamp).toMillis(),
          durationMinutes: row.duration_minutes as number,
          closedAt: (row.closed_at as Timestamp | null)?.toMillis() ?? null,
          reason: (row.reason as string | null) ?? null,
        };
      });
      onChange(unlocks.sort((a, b) => b.openedAt - a.openedAt));
    },
    onError
  );
}

export async function createUnlock(
  data: {
    season: SeasonYear;
    round: number;
    session: SessionKey;
    durationMinutes: number;
    reason: string | null;
    userId: string;
  },
  db: Firestore
): Promise<void> {
  await addDoc(collection(db, "race_unlocks"), {
    season: data.season,
    round: data.round,
    session: data.session,
    duration_minutes: data.durationMinutes,
    reason: data.reason,
    opened_by: data.userId,
    opened_at: serverTimestamp(),
    closed_at: null,
  });
}

export async function closeUnlock(id: string, db: Firestore): Promise<void> {
  await updateDoc(doc(db, "race_unlocks", id), { closed_at: serverTimestamp() });
}
