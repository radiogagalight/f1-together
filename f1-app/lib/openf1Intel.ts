import { DRIVERS } from "./data";

/** Normalize a driver's full name to a slug (e.g. "Max Verstappen" -> "max-verstappen"). */
function fullNameToSlug(fullName: string): string {
  return fullName
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-");
}

// ─── Circuit keyword map (mirrors openf1.ts — avoids coupling) ─────────────────

// Keywords matched against BOTH circuit_short_name AND meeting_name (case-insensitive).
// Verified against OpenF1 2024 + 2025 meeting data.
const CIRCUIT_KEYWORDS: Record<number, string> = {
  1: "australia", 2: "shanghai", 3: "suzuka", 4: "miami",
  5: "montreal", 6: "monaco", 7: "catalu", 8: "spielberg",
  9: "silverstone", 10: "spa", 11: "hungaroring", 12: "zandvoort",
  13: "monza", 14: "madring", 15: "baku", 16: "kuala lumpur", // OpenF1 lists the 2026 Sepang round as "Kuala Lumpur"
  17: "singapore", 18: "austin", 19: "mexico", 20: "interlagos",
  21: "vegas", 22: "lusail", 23: "yas",
};

const BASE = "https://api.openf1.org/v1";

async function apiFetch<T>(path: string): Promise<T[]> {
  try {
    const res = await fetch(`${BASE}${path}`, { next: { revalidate: 3600 } });
    if (!res.ok) return [];
    return res.json() as Promise<T[]>;
  } catch {
    return [];
  }
}

// ─── Types ────────────────────────────────────────────────────────────────────

export interface DriverRef {
  driverId: string | null;  // null = not on 2026 grid
  rawName: string;          // always present for display fallback
}

export interface HistoricalResult {
  year: number;
  available: boolean;
  qualPole: DriverRef | null;
  qualP2: DriverRef | null;
  qualP3: DriverRef | null;
  raceWinner: DriverRef | null;
  raceP2: DriverRef | null;
  raceP3: DriverRef | null;
  fastestLap: DriverRef | null;
  safetyCar: boolean | null;
  sprintQualPole: DriverRef | null;
  sprintQualP2: DriverRef | null;
  sprintQualP3: DriverRef | null;
  sprintWinner: DriverRef | null;
  sprintP2: DriverRef | null;
  sprintP3: DriverRef | null;
}

export interface DriverFormRow {
  driverId: string;
  driverName: string;
  team: string;
  positions: Array<{ raceName: string; position: number | null }>;
}

// ─── Name resolution ──────────────────────────────────────────────────────────

function slugToDriverRef(slug: string, rawName: string): DriverRef {
  const match = DRIVERS.find((d) => fullNameToSlug(d.name) === slug);
  return { driverId: match?.id ?? null, rawName };
}

// ─── Session key helpers ──────────────────────────────────────────────────────

export async function getHistoricalMeetingKey(round: number, year: number): Promise<number | null> {
  const keyword = CIRCUIT_KEYWORDS[round];
  if (!keyword) return null;
  const meetings = await apiFetch<{ meeting_key: number; circuit_short_name: string; meeting_name: string; year: number }>(
    `/meetings?year=${year}`
  );
  const match = meetings.find((m) => {
    const circuit = (m.circuit_short_name ?? "").toLowerCase();
    const name    = (m.meeting_name    ?? "").toLowerCase();
    return circuit.includes(keyword) || name.includes(keyword);
  });
  return match?.meeting_key ?? null;
}

async function getHistoricalSessionKey(meetingKey: number, sessionName: string): Promise<number | null> {
  const sessions = await apiFetch<{ session_key: number; session_name: string }>(
    `/sessions?meeting_key=${meetingKey}`
  );
  const match = sessions.find(
    (s) => s.session_name.toLowerCase() === sessionName.toLowerCase()
  );
  return match?.session_key ?? null;
}

// ─── Driver map from session ──────────────────────────────────────────────────

export async function fetchSessionDriverMap(sessionKey: number): Promise<Map<number, DriverRef>> {
  const drivers = await apiFetch<{ driver_number: number; full_name: string }>(
    `/drivers?session_key=${sessionKey}`
  );
  const map = new Map<number, DriverRef>();
  for (const d of drivers) {
    if (!d.full_name) continue;
    const slug = fullNameToSlug(d.full_name);
    map.set(d.driver_number, slugToDriverRef(slug, d.full_name));
  }
  return map;
}

// ─── Final positions (targeted — avoids downloading full telemetry stream) ────

// Queries P1, P2, P3 separately. Each returns ~30 rows vs. ~20 000 for the
// full unfiltered stream, making this safe to call from the browser.
async function fetchTop3PositionMap(sessionKey: number): Promise<Map<number, number>> {
  const [p1rows, p2rows, p3rows] = await Promise.all([
    apiFetch<{ driver_number: number; date: string }>(`/position?session_key=${sessionKey}&position=1`),
    apiFetch<{ driver_number: number; date: string }>(`/position?session_key=${sessionKey}&position=2`),
    apiFetch<{ driver_number: number; date: string }>(`/position?session_key=${sessionKey}&position=3`),
  ]);

  function lastDriver(rows: Array<{ driver_number: number; date: string }>): number | null {
    if (rows.length === 0) return null;
    return rows.reduce((best, r) => r.date > best.date ? r : best).driver_number;
  }

  const map = new Map<number, number>();
  const d1 = lastDriver(p1rows);
  const d2 = lastDriver(p2rows);
  const d3 = lastDriver(p3rows);
  if (d1 !== null) map.set(d1, 1);
  if (d2 !== null) map.set(d2, 2);
  if (d3 !== null) map.set(d3, 3);
  return map;
}

function positionDriverRef(
  pos: number,
  posMap: Map<number, number>,
  driverMap: Map<number, DriverRef>
): DriverRef | null {
  for (const [num, p] of posMap.entries()) {
    if (p === pos) return driverMap.get(num) ?? null;
  }
  return null;
}

// Fetch driver map + top-3 positions for any session in parallel
async function fetchSessionTop3(sessionKey: number): Promise<{
  driverMap: Map<number, DriverRef>;
  posMap: Map<number, number>;
}> {
  const [driverMap, posMap] = await Promise.all([
    fetchSessionDriverMap(sessionKey),
    fetchTop3PositionMap(sessionKey),
  ]);
  return { driverMap, posMap };
}

// ─── Main orchestrator ────────────────────────────────────────────────────────

export async function fetchHistoricalCircuitResult(
  round: number,
  year: number
): Promise<HistoricalResult> {
  const base: HistoricalResult = {
    year,
    available: false,
    qualPole: null, qualP2: null, qualP3: null,
    raceWinner: null, raceP2: null, raceP3: null,
    fastestLap: null, safetyCar: null,
    sprintQualPole: null, sprintQualP2: null, sprintQualP3: null,
    sprintWinner: null, sprintP2: null, sprintP3: null,
  };

  try {
    const meetingKey = await getHistoricalMeetingKey(round, year);
    if (!meetingKey) return base;
    base.available = true;

    // Fetch all sessions in one call, extract keys synchronously
    const sessions = await apiFetch<{ session_key: number; session_name: string }>(
      `/sessions?meeting_key=${meetingKey}`
    );
    function sessionKey(name: string): number | null {
      return sessions.find((s) => s.session_name.toLowerCase() === name.toLowerCase())?.session_key ?? null;
    }
    const qualKey    = sessionKey("Qualifying");
    const raceKey    = sessionKey("Race");
    const sqKey      = sessionKey("Sprint Qualifying") ?? sessionKey("Sprint Shootout");
    const sprintKey  = sessionKey("Sprint");

    // Run all session data fetches in parallel
    const [qualData, raceData, sqData, sprintData] = await Promise.all([
      qualKey   ? fetchSessionTop3(qualKey).catch(() => null)   : Promise.resolve(null),
      raceKey   ? Promise.all([
                    fetchSessionTop3(raceKey),
                    apiFetch<{ category: string; message: string }>(`/race_control?session_key=${raceKey}`),
                  ]).catch(() => null)                           : Promise.resolve(null),
      sqKey     ? fetchSessionTop3(sqKey).catch(() => null)     : Promise.resolve(null),
      sprintKey ? fetchSessionTop3(sprintKey).catch(() => null) : Promise.resolve(null),
    ]);

    // ── Qualifying ──────────────────────────────────────────────────────────
    if (qualData) {
      const { driverMap, posMap } = qualData;
      base.qualPole = positionDriverRef(1, posMap, driverMap);
      base.qualP2   = positionDriverRef(2, posMap, driverMap);
      base.qualP3   = positionDriverRef(3, posMap, driverMap);
    }

    // ── Race ────────────────────────────────────────────────────────────────
    if (raceData) {
      const [{ driverMap, posMap }, scEvents] = raceData;
      base.raceWinner = positionDriverRef(1, posMap, driverMap);
      base.raceP2     = positionDriverRef(2, posMap, driverMap);
      base.raceP3     = positionDriverRef(3, posMap, driverMap);

      // Fetch laps only for the top 3 finishers — much smaller than full stream
      const top3nums = [1, 2, 3].map((p) => {
        for (const [num, pos] of posMap.entries()) if (pos === p) return num;
        return null;
      }).filter((n): n is number => n !== null);

      if (top3nums.length > 0) {
        const lapArrays = await Promise.all(
          top3nums.map((n) =>
            apiFetch<{ driver_number: number; lap_duration: number | null }>(
              `/laps?session_key=${raceKey!}&driver_number=${n}`
            )
          )
        );
        const allLaps = lapArrays.flat().filter(
          (l) => l.lap_duration !== null && l.lap_duration > 60
        ) as Array<{ driver_number: number; lap_duration: number }>;
        if (allLaps.length > 0) {
          const fl = allLaps.reduce((b, l) => l.lap_duration < b.lap_duration ? l : b);
          base.fastestLap = driverMap.get(fl.driver_number) ?? null;
        }
      }

      base.safetyCar = scEvents.length > 0
        ? scEvents.some((e) => e.category === "SafetyCar" && !e.message?.toLowerCase().includes("virtual"))
        : null;
    }

    // ── Sprint Qualifying ────────────────────────────────────────────────────
    if (sqData) {
      const { driverMap, posMap } = sqData;
      base.sprintQualPole = positionDriverRef(1, posMap, driverMap);
      base.sprintQualP2   = positionDriverRef(2, posMap, driverMap);
      base.sprintQualP3   = positionDriverRef(3, posMap, driverMap);
    }

    // ── Sprint Race ──────────────────────────────────────────────────────────
    if (sprintData) {
      const { driverMap, posMap } = sprintData;
      base.sprintWinner = positionDriverRef(1, posMap, driverMap);
      base.sprintP2     = positionDriverRef(2, posMap, driverMap);
      base.sprintP3     = positionDriverRef(3, posMap, driverMap);
    }
  } catch { /* top-level safety net */ }

  return base;
}

// ─── Driver form (Drivers tab) ────────────────────────────────────────────────

export async function getLastNRaceSessions(
  year: number,
  n: number
): Promise<Array<{ sessionKey: number; raceName: string }>> {
  const meetings = await apiFetch<{ meeting_key: number; meeting_name: string; date_start: string }>(
    `/meetings?year=${year}`
  );
  if (meetings.length === 0) return [];

  const sorted = [...meetings].sort(
    (a, b) => new Date(a.date_start).getTime() - new Date(b.date_start).getTime()
  );
  const lastN = sorted.slice(-n);

  const results: Array<{ sessionKey: number; raceName: string }> = [];
  for (const meeting of lastN) {
    const sessions = await apiFetch<{ session_key: number; session_name: string; meeting_key: number }>(
      `/sessions?meeting_key=${meeting.meeting_key}`
    );
    const race = sessions.find((s) => s.session_name.toLowerCase() === "race");
    if (race) {
      results.push({
        sessionKey: race.session_key,
        raceName: meeting.meeting_name.replace("Grand Prix", "GP"),
      });
    }
  }
  return results;
}

export async function fetchDriverFormData(year: number, numRaces: number): Promise<DriverFormRow[]> {
  const sessions = await getLastNRaceSessions(year, numRaces);
  if (sessions.length === 0) return [];

  // Fetch all sessions in parallel
  const sessionData = await Promise.all(
    sessions.map(async ({ sessionKey, raceName }) => {
      const [driverMap, posMap] = await Promise.all([
        fetchSessionDriverMap(sessionKey),
        fetchTop3PositionMap(sessionKey),
      ]);
      return { raceName, driverMap, posMap };
    })
  );

  // Build a map: driverName -> DriverRef (first seen)
  const driverRefs = new Map<string, DriverRef>();
  for (const { driverMap } of sessionData) {
    for (const ref of driverMap.values()) {
      if (!driverRefs.has(ref.rawName)) {
        driverRefs.set(ref.rawName, ref);
      }
    }
  }

  // For each driver found, build their form row
  const rows: DriverFormRow[] = [];
  for (const [rawName, ref] of driverRefs.entries()) {
    // Only include drivers on the 2026 grid (have a driverId)
    if (!ref.driverId) continue;
    const driver = DRIVERS.find((d) => d.id === ref.driverId);
    if (!driver) continue;

    const positions = sessions.map(({ raceName }, i) => {
      const { driverMap, posMap } = sessionData[i];
      // Find this driver's number in the session
      let position: number | null = null;
      for (const [num, dr] of driverMap.entries()) {
        if (dr.rawName === rawName) {
          position = posMap.get(num) ?? null;
          break;
        }
      }
      return { raceName, position };
    });

    rows.push({
      driverId: driver.id,
      driverName: driver.name,
      team: driver.team,
      positions,
    });
  }

  return rows;
}
