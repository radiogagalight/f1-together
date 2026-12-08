"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import type { SeasonYear } from "@/lib/data";
import { getDb } from "@/lib/firebase/db";
import { subscribeUnlocks } from "@/lib/unlockStorage";
import type { Unlock } from "@/lib/unlocks";

const NO_UNLOCKS: Unlock[] = [];

/**
 * A season's unlock log, updated live. Signed-out users see none, and a failed
 * read leaves every started session locked.
 */
export function useUnlocks(season: SeasonYear): { unlocks: Unlock[]; error: boolean } {
  const { user } = useAuth();
  const key = user ? `${user.uid}:${season}` : null;
  const [state, setState] = useState({ key: null as string | null, unlocks: NO_UNLOCKS, error: false });

  useEffect(() => {
    if (!key) return;
    return subscribeUnlocks(
      season,
      getDb(),
      (unlocks) => setState({ key, unlocks, error: false }),
      (error) => {
        console.error("[useUnlocks] could not read the unlock log", error);
        setState({ key, unlocks: NO_UNLOCKS, error: true });
      }
    );
  }, [key, season]);

  return state.key === key
    ? { unlocks: state.unlocks, error: state.error }
    : { unlocks: NO_UNLOCKS, error: false };
}
