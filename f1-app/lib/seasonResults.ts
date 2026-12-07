import type { Firestore } from "firebase/firestore";
import { loadAllClassifications } from "./classificationStorage";
import { ACTIVE_SEASON, type SeasonYear } from "./data";
import { aggregateChampionship, mergeClassifications } from "./f1Points";
import { loadAllRaceResults } from "./resultsStorage";
import type { SeasonResultsPayload } from "./types";

export async function loadSeasonResultsPayload(
  db: Firestore,
  season: SeasonYear = ACTIVE_SEASON
): Promise<SeasonResultsPayload> {
  const [stored, raceResults] = await Promise.all([
    loadAllClassifications(db, season),
    loadAllRaceResults(db, season),
  ]);

  const classifications = mergeClassifications(stored, raceResults);
  const { driverStandings, constructorStandings, completedRounds } =
    aggregateChampionship(classifications, raceResults, season);

  return {
    classifications,
    driverStandings,
    constructorStandings,
    completedRounds,
    raceResults,
  };
}
