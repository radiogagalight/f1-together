import type { Driver, Constructor, Category, SeasonPredictions } from "./types";

// ─────────────────────────────────────────────────────────────────────────────
// Seasons
//
// Every season's grid, calendar, prediction categories and final answers live in
// its own config block below, keyed in SEASON_CONFIG. Nothing in the app should
// assume "the 2026 data" — it reads the ACTIVE_SEASON (for the editable / current
// surfaces: predictions, home, admin entry) or a specific season (for the
// retrospective surfaces: standings, results).
//
// To roll a new season over:
//   1. Add its DRIVERS_/CONSTRUCTORS_/RACES_/CATEGORIES_/SEASON_ANSWERS_ blocks.
//   2. Register it in SEASONS + SEASON_CONFIG.
//   3. Bump ACTIVE_SEASON.
//   4. Fill in SEASON_ANSWERS once the season finishes.
// Firestore docs are namespaced per season (see lib/raceStorage, lib/storage,
// etc.), so standing up a new season never overwrites the archived one.
// ─────────────────────────────────────────────────────────────────────────────

export type SeasonYear = 2026 | 2027;

/** All seasons the app knows about, oldest first. */
export const SEASONS: SeasonYear[] = [2026, 2027];

/**
 * The season currently open for predictions and new results entry. Drives the
 * editable surfaces (season/midseason/race predictions, home next-race hero,
 * admin results entry). Retrospective surfaces use getDisplaySeason() instead.
 */
export const ACTIVE_SEASON: SeasonYear = 2027;

export interface Race {
  r: number;
  name: string;
  circuit: string;
  flag: string;
  date: string;
  /** Approximate UTC race start time. Locks race predictions and reveals all predictions in Group page. */
  startUtc: string;
  /** Approximate UTC qualifying start time. Locks qualifying predictions (Pole/P2/P3). */
  qualifyingUtc: string;
  /** Temporary admin override: qualifying predictions stay editable until this UTC time. */
  qualUnlockUntilUtc?: string;
  /** Temporary admin override: race predictions stay editable until this UTC time. */
  raceUnlockUntilUtc?: string;
  /** UTC start of FP1 — enables the race weekend countdown card when present. */
  weekendStartUtc?: string;
  sprint: boolean;
  /** Sprint weekends only: UTC start of Sprint Qualifying. Locks sprint predictions. */
  sprintQualifyingUtc?: string;
  /** Temporary admin override: sprint qualifying predictions stay editable until this UTC time. */
  sprintQualUnlockUntilUtc?: string;
  /** Sprint weekends only: UTC start of the Sprint Race. */
  sprintStartUtc?: string;
  /** Temporary admin override: sprint race predictions stay editable until this UTC time. */
  sprintUnlockUntilUtc?: string;
}

export interface SeasonConfig {
  year: SeasonYear;
  drivers: Driver[];
  constructors: Constructor[];
  races: Race[];
  categories: Category[];
  /** Final outcomes for the season predictions. Null = not yet decided (TBD). */
  seasonAnswers: Record<keyof SeasonPredictions, string | null>;
}

// ═══════════════════════════════════════════════════════════════════════════
// 2026 season (archived — final)
// ═══════════════════════════════════════════════════════════════════════════

const DRIVERS_2026: Driver[] = [
  { id: "max-verstappen",    name: "Max Verstappen",    team: "Red Bull"      },
  { id: "isack-hadjar",      name: "Isack Hadjar",      team: "Red Bull"      },
  { id: "lewis-hamilton",    name: "Lewis Hamilton",    team: "Ferrari"       },
  { id: "charles-leclerc",   name: "Charles Leclerc",   team: "Ferrari"       },
  { id: "george-russell",    name: "George Russell",    team: "Mercedes"      },
  { id: "kimi-antonelli",    name: "Kimi Antonelli",    team: "Mercedes"      },
  { id: "lando-norris",      name: "Lando Norris",      team: "McLaren"       },
  { id: "oscar-piastri",     name: "Oscar Piastri",     team: "McLaren"       },
  { id: "fernando-alonso",   name: "Fernando Alonso",   team: "Aston Martin"  },
  { id: "lance-stroll",      name: "Lance Stroll",      team: "Aston Martin"  },
  { id: "pierre-gasly",      name: "Pierre Gasly",      team: "Alpine"        },
  { id: "franco-colapinto",  name: "Franco Colapinto",  team: "Alpine"        },
  { id: "carlos-sainz",      name: "Carlos Sainz",      team: "Williams"      },
  { id: "alexander-albon",   name: "Alexander Albon",   team: "Williams"      },
  { id: "nico-hulkenberg",   name: "Nico Hülkenberg",   team: "Audi"          },
  { id: "gabriel-bortoleto", name: "Gabriel Bortoleto", team: "Audi"          },
  { id: "liam-lawson",       name: "Liam Lawson",       team: "Racing Bulls"  },
  { id: "arvid-lindblad",    name: "Arvid Lindblad",    team: "Racing Bulls"  },
  { id: "oliver-bearman",    name: "Oliver Bearman",    team: "Haas"          },
  { id: "esteban-ocon",      name: "Esteban Ocon",      team: "Haas"          },
  { id: "valtteri-bottas",   name: "Valtteri Bottas",   team: "Cadillac"      },
  { id: "sergio-perez",      name: "Sergio Pérez",      team: "Cadillac"      },
];

const CONSTRUCTORS_2026: Constructor[] = [
  { id: "red-bull", name: "Red Bull" },
  { id: "ferrari", name: "Ferrari" },
  { id: "mercedes", name: "Mercedes" },
  { id: "mclaren", name: "McLaren" },
  { id: "aston-martin", name: "Aston Martin" },
  { id: "alpine", name: "Alpine" },
  { id: "williams", name: "Williams" },
  { id: "audi", name: "Audi" },
  { id: "racing-bulls", name: "Racing Bulls" },
  { id: "haas", name: "Haas" },
  { id: "cadillac", name: "Cadillac" },
];

// startUtc: approximate UTC race start time (based on historical patterns per circuit).
// qualifyingUtc: approximate UTC qualifying start time. Confirmed from session data where available,
//   otherwise estimated from historical patterns. Sprint weekends: qualifying is Sunday morning
//   before the race (~3h prior). Regular weekends: qualifying is Saturday afternoon.
const RACES_2026: Race[] = [
  { r:  1, name: "Australian Grand Prix",          circuit: "Albert Park Circuit",             flag: "🇦🇺", date: "2026-03-08", startUtc: "2026-03-08T04:00:00Z", qualifyingUtc: "2026-03-07T05:00:00Z", weekendStartUtc: "2026-03-06T01:30:00Z", sprint: false },
  { r:  2, name: "Chinese Grand Prix",              circuit: "Shanghai International Circuit",  flag: "🇨🇳", date: "2026-03-15", startUtc: "2026-03-15T07:00:00Z", qualifyingUtc: "2026-03-14T07:00:00Z", weekendStartUtc: "2026-03-13T03:30:00Z", sprint: true,  sprintQualifyingUtc: "2026-03-13T07:30:00Z", sprintStartUtc: "2026-03-14T03:00:00Z" },
  { r:  3, name: "Japanese Grand Prix",             circuit: "Suzuka Circuit",                  flag: "🇯🇵", date: "2026-03-29", startUtc: "2026-03-29T05:00:00Z", qualifyingUtc: "2026-03-28T06:00:00Z", weekendStartUtc: "2026-03-27T02:30:00Z", sprint: false },
  { r:  4, name: "Miami Grand Prix",                circuit: "Miami International Autodrome",   flag: "🇺🇸", date: "2026-05-03", startUtc: "2026-05-03T20:00:00Z", qualifyingUtc: "2026-05-02T20:00:00Z", weekendStartUtc: "2026-05-01T16:30:00Z", sprint: true,  sprintQualifyingUtc: "2026-05-01T21:00:00Z", sprintStartUtc: "2026-05-02T16:00:00Z" },
  { r:  5, name: "Canadian Grand Prix",             circuit: "Circuit Gilles Villeneuve",       flag: "🇨🇦", date: "2026-05-24", startUtc: "2026-05-24T20:00:00Z", qualifyingUtc: "2026-05-23T20:00:00Z", weekendStartUtc: "2026-05-22T16:30:00Z", sprint: true,  sprintQualifyingUtc: "2026-05-22T21:00:00Z", sprintStartUtc: "2026-05-23T16:00:00Z" },
  { r:  6, name: "Monaco Grand Prix",               circuit: "Circuit de Monaco",               flag: "🇲🇨", date: "2026-06-07", startUtc: "2026-06-07T13:00:00Z", qualifyingUtc: "2026-06-06T14:00:00Z", weekendStartUtc: "2026-06-05T11:30:00Z", sprint: false },
  { r:  7, name: "Barcelona-Catalunya Grand Prix",  circuit: "Circuit de Barcelona-Catalunya",  flag: "🇪🇸", date: "2026-06-14", startUtc: "2026-06-14T13:00:00Z", qualifyingUtc: "2026-06-13T14:00:00Z", weekendStartUtc: "2026-06-12T11:30:00Z", sprint: false },
  { r:  8, name: "Austrian Grand Prix",             circuit: "Red Bull Ring",                   flag: "🇦🇹", date: "2026-06-28", startUtc: "2026-06-28T13:00:00Z", qualifyingUtc: "2026-06-27T14:00:00Z", weekendStartUtc: "2026-06-26T11:30:00Z", sprint: false },
  { r:  9, name: "British Grand Prix",              circuit: "Silverstone Circuit",             flag: "🇬🇧", date: "2026-07-05", startUtc: "2026-07-05T14:00:00Z", qualifyingUtc: "2026-07-04T15:00:00Z", weekendStartUtc: "2026-07-03T11:30:00Z", sprint: true,  sprintQualifyingUtc: "2026-07-03T15:30:00Z", sprintStartUtc: "2026-07-04T11:00:00Z" },
  { r: 10, name: "Belgian Grand Prix",              circuit: "Circuit de Spa-Francorchamps",    flag: "🇧🇪", date: "2026-07-19", startUtc: "2026-07-19T13:00:00Z", qualifyingUtc: "2026-07-18T14:00:00Z", weekendStartUtc: "2026-07-17T11:30:00Z", sprint: false },
  { r: 11, name: "Hungarian Grand Prix",            circuit: "Hungaroring",                     flag: "🇭🇺", date: "2026-07-26", startUtc: "2026-07-26T13:00:00Z", qualifyingUtc: "2026-07-25T14:00:00Z", weekendStartUtc: "2026-07-24T11:30:00Z", sprint: false },
  { r: 12, name: "Dutch Grand Prix",                circuit: "Circuit Zandvoort",               flag: "🇳🇱", date: "2026-08-23", startUtc: "2026-08-23T13:00:00Z", qualifyingUtc: "2026-08-22T14:00:00Z", weekendStartUtc: "2026-08-21T10:30:00Z", sprint: true,  sprintQualifyingUtc: "2026-08-21T14:30:00Z", sprintStartUtc: "2026-08-22T09:00:00Z" },
  { r: 13, name: "Italian Grand Prix",              circuit: "Autodromo Nazionale Monza",       flag: "🇮🇹", date: "2026-09-06", startUtc: "2026-09-06T13:00:00Z", qualifyingUtc: "2026-09-05T14:00:00Z", weekendStartUtc: "2026-09-04T10:30:00Z", sprint: false },
  { r: 14, name: "Spanish Grand Prix",              circuit: "Madring, Madrid",                 flag: "🇪🇸", date: "2026-09-13", startUtc: "2026-09-13T13:00:00Z", qualifyingUtc: "2026-09-12T14:00:00Z", weekendStartUtc: "2026-09-11T11:30:00Z", sprint: false },
  { r: 15, name: "Azerbaijan Grand Prix",           circuit: "Baku City Circuit",               flag: "🇦🇿", date: "2026-09-26", startUtc: "2026-09-26T11:00:00Z", qualifyingUtc: "2026-09-25T12:00:00Z", raceUnlockUntilUtc: "2026-09-26T15:19:00Z", weekendStartUtc: "2026-09-24T08:30:00Z", sprint: false },
  { r: 16, name: "Bahrain Grand Prix",              circuit: "Sepang International Circuit",    flag: "🇲🇾", date: "2026-10-04", startUtc: "2026-10-04T07:00:00Z", qualifyingUtc: "2026-10-03T08:00:00Z", raceUnlockUntilUtc: "2026-10-04T16:11:00Z", weekendStartUtc: "2026-10-02T04:30:00Z", sprint: false },
  { r: 17, name: "Singapore Grand Prix",            circuit: "Marina Bay Street Circuit",       flag: "🇸🇬", date: "2026-10-11", startUtc: "2026-10-11T12:00:00Z", qualifyingUtc: "2026-10-10T13:00:00Z", qualUnlockUntilUtc: "2026-10-10T15:48:00Z", weekendStartUtc: "2026-10-09T08:30:00Z", sprint: true,  sprintQualifyingUtc: "2026-10-09T13:00:00Z", sprintStartUtc: "2026-10-10T08:00:00Z" },
  { r: 18, name: "United States Grand Prix",        circuit: "Circuit of the Americas",         flag: "🇺🇸", date: "2026-10-25", startUtc: "2026-10-25T20:00:00Z", qualifyingUtc: "2026-10-24T21:00:00Z", qualUnlockUntilUtc: "2026-10-25T22:08:00Z", raceUnlockUntilUtc: "2026-10-25T22:08:00Z", weekendStartUtc: "2026-10-23T17:30:00Z", sprint: false },
  { r: 19, name: "Mexico City Grand Prix",          circuit: "Autódromo Hermanos Rodríguez",    flag: "🇲🇽", date: "2026-11-01", startUtc: "2026-11-01T20:00:00Z", qualifyingUtc: "2026-10-31T21:00:00Z", weekendStartUtc: "2026-10-30T18:30:00Z", sprint: false },
  { r: 20, name: "Brazilian Grand Prix",            circuit: "Autódromo José Carlos Pace",      flag: "🇧🇷", date: "2026-11-08", startUtc: "2026-11-08T17:00:00Z", qualifyingUtc: "2026-11-07T18:00:00Z", weekendStartUtc: "2026-11-06T15:30:00Z", sprint: false },
  { r: 21, name: "Las Vegas Grand Prix",            circuit: "Las Vegas Strip Circuit",         flag: "🇺🇸", date: "2026-11-21", startUtc: "2026-11-22T04:00:00Z", qualifyingUtc: "2026-11-21T04:00:00Z", weekendStartUtc: "2026-11-20T00:30:00Z", sprint: false },
  { r: 22, name: "Qatar Grand Prix",                circuit: "Lusail International Circuit",    flag: "🇶🇦", date: "2026-11-29", startUtc: "2026-11-29T16:00:00Z", qualifyingUtc: "2026-11-28T18:00:00Z", raceUnlockUntilUtc: "2026-11-30T16:43:20Z", weekendStartUtc: "2026-11-27T13:30:00Z", sprint: false },
  { r: 23, name: "Abu Dhabi Grand Prix",            circuit: "Yas Marina Circuit",              flag: "🇦🇪", date: "2026-12-06", startUtc: "2026-12-06T13:00:00Z", qualifyingUtc: "2026-12-05T14:00:00Z", qualUnlockUntilUtc: "2026-12-05T18:43:17Z", weekendStartUtc: "2026-12-04T09:30:00Z", sprint: false },
];

const CATEGORIES_2026: Category[] = [
  { key: "wdcWinner",           label: "World Drivers' Champion",      description: "Who wins the 2026 WDC?",                                 type: "driver"      },
  { key: "wccWinner",           label: "World Constructors' Champion", description: "Which team wins the 2026 WCC?",                           type: "constructor" },
  { key: "mostWins",            label: "Most Race Wins",               description: "Which driver wins the most races?",                       type: "driver"      },
  { key: "mostPoles",           label: "Most Pole Positions",          description: "Which driver takes the most poles?",                      type: "driver"      },
  { key: "mostPodiums",         label: "Most Podiums",                 description: "Which driver finishes on the podium most?",               type: "driver"      },
  { key: "mostDnfsDriver",      label: "Most Season DNFs — Driver",     description: "Which driver will have the most DNFs by season end?",     type: "driver"      },
  { key: "mostDnfsConstructor", label: "Most Season DNFs — Constructor", description: "Which team will have the most DNFs by season end?",     type: "constructor" },
];

/** Final 2026 outcomes for the season predictions. */
const SEASON_ANSWERS_2026: Record<keyof SeasonPredictions, string | null> = {
  wdcWinner: "kimi-antonelli",
  wccWinner: "mercedes",
  mostWins: "kimi-antonelli",
  mostPoles: "kimi-antonelli",
  mostPodiums: "kimi-antonelli",
  mostDnfsDriver: "lance-stroll",
  mostDnfsConstructor: "aston-martin",
};

// ═══════════════════════════════════════════════════════════════════════════
// 2027 season (active)
//
// Grid + calendar (rounds, names, circuits, dates, sprint flags) are from the
// published 2027 F1 calendar and the confirmed 2027 entry list
// (en.wikipedia.org/wiki/2027_Formula_One_World_Championship, read Dec 2026).
// Only grid change vs 2026: Haas runs Rafael Câmara in place of Esteban Ocon.
//
// ⚠️ Session UTC times (startUtc / qualifyingUtc / weekendStartUtc and the
// sprint times) are ESTIMATES based on each circuit's historical slot, pending
// F1's official 2027 timetable. Dates, rounds and sprint flags are confirmed.
// Update the times (and add qual/raceUnlock overrides as needed) once the
// official session schedule is published.
// ═══════════════════════════════════════════════════════════════════════════

const DRIVERS_2027: Driver[] = [
  { id: "max-verstappen",    name: "Max Verstappen",    team: "Red Bull"      },
  { id: "isack-hadjar",      name: "Isack Hadjar",      team: "Red Bull"      },
  { id: "lewis-hamilton",    name: "Lewis Hamilton",    team: "Ferrari"       },
  { id: "charles-leclerc",   name: "Charles Leclerc",   team: "Ferrari"       },
  { id: "george-russell",    name: "George Russell",    team: "Mercedes"      },
  { id: "kimi-antonelli",    name: "Kimi Antonelli",    team: "Mercedes"      },
  { id: "lando-norris",      name: "Lando Norris",      team: "McLaren"       },
  { id: "oscar-piastri",     name: "Oscar Piastri",     team: "McLaren"       },
  { id: "fernando-alonso",   name: "Fernando Alonso",   team: "Aston Martin"  },
  { id: "lance-stroll",      name: "Lance Stroll",      team: "Aston Martin"  },
  { id: "pierre-gasly",      name: "Pierre Gasly",      team: "Alpine"        },
  { id: "franco-colapinto",  name: "Franco Colapinto",  team: "Alpine"        },
  { id: "carlos-sainz",      name: "Carlos Sainz",      team: "Williams"      },
  { id: "alexander-albon",   name: "Alexander Albon",   team: "Williams"      },
  { id: "nico-hulkenberg",   name: "Nico Hülkenberg",   team: "Audi"          },
  { id: "gabriel-bortoleto", name: "Gabriel Bortoleto", team: "Audi"          },
  { id: "liam-lawson",       name: "Liam Lawson",       team: "Racing Bulls"  },
  { id: "arvid-lindblad",    name: "Arvid Lindblad",    team: "Racing Bulls"  },
  { id: "oliver-bearman",    name: "Oliver Bearman",    team: "Haas"          },
  { id: "rafael-camara",     name: "Rafael Câmara",     team: "Haas"          },
  { id: "valtteri-bottas",   name: "Valtteri Bottas",   team: "Cadillac"      },
  { id: "sergio-perez",      name: "Sergio Pérez",      team: "Cadillac"      },
];

const CONSTRUCTORS_2027: Constructor[] = [
  { id: "red-bull", name: "Red Bull" },
  { id: "ferrari", name: "Ferrari" },
  { id: "mercedes", name: "Mercedes" },
  { id: "mclaren", name: "McLaren" },
  { id: "aston-martin", name: "Aston Martin" },
  { id: "alpine", name: "Alpine" },
  { id: "williams", name: "Williams" },
  { id: "audi", name: "Audi" },
  { id: "racing-bulls", name: "Racing Bulls" },
  { id: "haas", name: "Haas" },
  { id: "cadillac", name: "Cadillac" },
];

const RACES_2027: Race[] = [
  { r:  1, name: "Bahrain Grand Prix",              circuit: "Bahrain International Circuit",    flag: "🇧🇭", date: "2027-03-14", startUtc: "2027-03-14T15:00:00Z", qualifyingUtc: "2027-03-13T15:00:00Z", weekendStartUtc: "2027-03-12T11:30:00Z", sprint: true,  sprintQualifyingUtc: "2027-03-12T15:00:00Z", sprintStartUtc: "2027-03-13T11:30:00Z" },
  { r:  2, name: "Saudi Arabian Grand Prix",        circuit: "Jeddah Corniche Circuit",          flag: "🇸🇦", date: "2027-03-21", startUtc: "2027-03-21T17:00:00Z", qualifyingUtc: "2027-03-20T17:00:00Z", weekendStartUtc: "2027-03-19T13:30:00Z", sprint: false },
  { r:  3, name: "Australian Grand Prix",           circuit: "Albert Park Circuit",              flag: "🇦🇺", date: "2027-04-04", startUtc: "2027-04-04T04:00:00Z", qualifyingUtc: "2027-04-03T05:00:00Z", weekendStartUtc: "2027-04-02T01:30:00Z", sprint: true,  sprintQualifyingUtc: "2027-04-02T05:00:00Z", sprintStartUtc: "2027-04-03T03:00:00Z" },
  { r:  4, name: "Japanese Grand Prix",             circuit: "Suzuka Circuit",                   flag: "🇯🇵", date: "2027-04-11", startUtc: "2027-04-11T05:00:00Z", qualifyingUtc: "2027-04-10T06:00:00Z", weekendStartUtc: "2027-04-09T02:30:00Z", sprint: true,  sprintQualifyingUtc: "2027-04-09T06:00:00Z", sprintStartUtc: "2027-04-10T04:00:00Z" },
  { r:  5, name: "Chinese Grand Prix",              circuit: "Shanghai International Circuit",    flag: "🇨🇳", date: "2027-04-18", startUtc: "2027-04-18T07:00:00Z", qualifyingUtc: "2027-04-17T07:00:00Z", weekendStartUtc: "2027-04-16T03:30:00Z", sprint: false },
  { r:  6, name: "Miami Grand Prix",                circuit: "Miami International Autodrome",     flag: "🇺🇸", date: "2027-05-02", startUtc: "2027-05-02T20:00:00Z", qualifyingUtc: "2027-05-01T20:00:00Z", weekendStartUtc: "2027-04-30T16:30:00Z", sprint: false },
  { r:  7, name: "Canadian Grand Prix",             circuit: "Circuit Gilles Villeneuve",        flag: "🇨🇦", date: "2027-05-23", startUtc: "2027-05-23T20:00:00Z", qualifyingUtc: "2027-05-22T20:00:00Z", weekendStartUtc: "2027-05-21T16:30:00Z", sprint: true,  sprintQualifyingUtc: "2027-05-21T21:00:00Z", sprintStartUtc: "2027-05-22T16:00:00Z" },
  { r:  8, name: "Monaco Grand Prix",               circuit: "Circuit de Monaco",                flag: "🇲🇨", date: "2027-06-06", startUtc: "2027-06-06T13:00:00Z", qualifyingUtc: "2027-06-05T14:00:00Z", weekendStartUtc: "2027-06-04T11:30:00Z", sprint: true,  sprintQualifyingUtc: "2027-06-04T14:30:00Z", sprintStartUtc: "2027-06-05T09:00:00Z" },
  { r:  9, name: "Portuguese Grand Prix",           circuit: "Algarve International Circuit",     flag: "🇵🇹", date: "2027-06-20", startUtc: "2027-06-20T13:00:00Z", qualifyingUtc: "2027-06-19T14:00:00Z", weekendStartUtc: "2027-06-18T11:30:00Z", sprint: false },
  { r: 10, name: "British Grand Prix",              circuit: "Silverstone Circuit",              flag: "🇬🇧", date: "2027-07-04", startUtc: "2027-07-04T14:00:00Z", qualifyingUtc: "2027-07-03T15:00:00Z", weekendStartUtc: "2027-07-02T11:30:00Z", sprint: true,  sprintQualifyingUtc: "2027-07-02T15:30:00Z", sprintStartUtc: "2027-07-03T11:00:00Z" },
  { r: 11, name: "Austrian Grand Prix",             circuit: "Red Bull Ring",                    flag: "🇦🇹", date: "2027-07-11", startUtc: "2027-07-11T13:00:00Z", qualifyingUtc: "2027-07-10T14:00:00Z", weekendStartUtc: "2027-07-09T11:30:00Z", sprint: false },
  { r: 12, name: "Belgian Grand Prix",              circuit: "Circuit de Spa-Francorchamps",     flag: "🇧🇪", date: "2027-07-25", startUtc: "2027-07-25T13:00:00Z", qualifyingUtc: "2027-07-24T14:00:00Z", weekendStartUtc: "2027-07-23T11:30:00Z", sprint: false },
  { r: 13, name: "Hungarian Grand Prix",            circuit: "Hungaroring",                      flag: "🇭🇺", date: "2027-08-01", startUtc: "2027-08-01T13:00:00Z", qualifyingUtc: "2027-07-31T14:00:00Z", weekendStartUtc: "2027-07-30T11:30:00Z", sprint: false },
  { r: 14, name: "Italian Grand Prix",              circuit: "Autodromo Nazionale Monza",        flag: "🇮🇹", date: "2027-09-05", startUtc: "2027-09-05T13:00:00Z", qualifyingUtc: "2027-09-04T14:00:00Z", weekendStartUtc: "2027-09-03T10:30:00Z", sprint: true,  sprintQualifyingUtc: "2027-09-03T14:30:00Z", sprintStartUtc: "2027-09-04T09:00:00Z" },
  { r: 15, name: "Spanish Grand Prix",              circuit: "Madring, Madrid",                  flag: "🇪🇸", date: "2027-09-12", startUtc: "2027-09-12T13:00:00Z", qualifyingUtc: "2027-09-11T14:00:00Z", weekendStartUtc: "2027-09-10T11:30:00Z", sprint: false },
  { r: 16, name: "Azerbaijan Grand Prix",           circuit: "Baku City Circuit",                flag: "🇦🇿", date: "2027-09-26", startUtc: "2027-09-26T11:00:00Z", qualifyingUtc: "2027-09-25T12:00:00Z", weekendStartUtc: "2027-09-24T08:30:00Z", sprint: false },
  { r: 17, name: "Turkish Grand Prix",              circuit: "Istanbul Park",                    flag: "🇹🇷", date: "2027-10-03", startUtc: "2027-10-03T12:00:00Z", qualifyingUtc: "2027-10-02T13:00:00Z", weekendStartUtc: "2027-10-01T09:00:00Z", sprint: false },
  { r: 18, name: "Singapore Grand Prix",            circuit: "Marina Bay Street Circuit",        flag: "🇸🇬", date: "2027-10-10", startUtc: "2027-10-10T12:00:00Z", qualifyingUtc: "2027-10-09T13:00:00Z", weekendStartUtc: "2027-10-08T08:30:00Z", sprint: false },
  { r: 19, name: "United States Grand Prix",        circuit: "Circuit of the Americas",          flag: "🇺🇸", date: "2027-10-24", startUtc: "2027-10-24T20:00:00Z", qualifyingUtc: "2027-10-23T21:00:00Z", weekendStartUtc: "2027-10-22T17:30:00Z", sprint: false },
  { r: 20, name: "Mexico City Grand Prix",          circuit: "Autódromo Hermanos Rodríguez",     flag: "🇲🇽", date: "2027-10-31", startUtc: "2027-10-31T20:00:00Z", qualifyingUtc: "2027-10-30T21:00:00Z", weekendStartUtc: "2027-10-29T18:30:00Z", sprint: false },
  { r: 21, name: "São Paulo Grand Prix",            circuit: "Autódromo José Carlos Pace",       flag: "🇧🇷", date: "2027-11-07", startUtc: "2027-11-07T17:00:00Z", qualifyingUtc: "2027-11-06T18:00:00Z", weekendStartUtc: "2027-11-05T15:30:00Z", sprint: true,  sprintQualifyingUtc: "2027-11-05T18:30:00Z", sprintStartUtc: "2027-11-06T14:00:00Z" },
  { r: 22, name: "Las Vegas Grand Prix",            circuit: "Las Vegas Strip Circuit",          flag: "🇺🇸", date: "2027-11-20", startUtc: "2027-11-21T04:00:00Z", qualifyingUtc: "2027-11-20T04:00:00Z", weekendStartUtc: "2027-11-19T00:30:00Z", sprint: false },
  { r: 23, name: "Qatar Grand Prix",                circuit: "Lusail International Circuit",      flag: "🇶🇦", date: "2027-12-05", startUtc: "2027-12-05T16:00:00Z", qualifyingUtc: "2027-12-04T18:00:00Z", weekendStartUtc: "2027-12-03T13:30:00Z", sprint: true,  sprintQualifyingUtc: "2027-12-03T18:30:00Z", sprintStartUtc: "2027-12-04T14:00:00Z" },
  { r: 24, name: "Abu Dhabi Grand Prix",            circuit: "Yas Marina Circuit",               flag: "🇦🇪", date: "2027-12-12", startUtc: "2027-12-12T13:00:00Z", qualifyingUtc: "2027-12-11T14:00:00Z", weekendStartUtc: "2027-12-10T09:30:00Z", sprint: true,  sprintQualifyingUtc: "2027-12-10T14:30:00Z", sprintStartUtc: "2027-12-11T09:00:00Z" },
];

const CATEGORIES_2027: Category[] = [
  { key: "wdcWinner",           label: "World Drivers' Champion",      description: "Who wins the 2027 WDC?",                                 type: "driver"      },
  { key: "wccWinner",           label: "World Constructors' Champion", description: "Which team wins the 2027 WCC?",                           type: "constructor" },
  { key: "mostWins",            label: "Most Race Wins",               description: "Which driver wins the most races?",                       type: "driver"      },
  { key: "mostPoles",           label: "Most Pole Positions",          description: "Which driver takes the most poles?",                      type: "driver"      },
  { key: "mostPodiums",         label: "Most Podiums",                 description: "Which driver finishes on the podium most?",               type: "driver"      },
  { key: "mostDnfsDriver",      label: "Most Season DNFs — Driver",     description: "Which driver will have the most DNFs by season end?",     type: "driver"      },
  { key: "mostDnfsConstructor", label: "Most Season DNFs — Constructor", description: "Which team will have the most DNFs by season end?",     type: "constructor" },
];

/** 2027 outcomes — TBD until the season concludes. */
const SEASON_ANSWERS_2027: Record<keyof SeasonPredictions, string | null> = {
  wdcWinner: null,
  wccWinner: null,
  mostWins: null,
  mostPoles: null,
  mostPodiums: null,
  mostDnfsDriver: null,
  mostDnfsConstructor: null,
};

// ═══════════════════════════════════════════════════════════════════════════
// Registry + resolution
// ═══════════════════════════════════════════════════════════════════════════

export const SEASON_CONFIG: Record<SeasonYear, SeasonConfig> = {
  2026: {
    year: 2026,
    drivers: DRIVERS_2026,
    constructors: CONSTRUCTORS_2026,
    races: RACES_2026,
    categories: CATEGORIES_2026,
    seasonAnswers: SEASON_ANSWERS_2026,
  },
  2027: {
    year: 2027,
    drivers: DRIVERS_2027,
    constructors: CONSTRUCTORS_2027,
    races: RACES_2027,
    categories: CATEGORIES_2027,
    seasonAnswers: SEASON_ANSWERS_2027,
  },
};

/** Resolve a season's config, falling back to the active season for unknown years. */
export function getSeasonConfig(season: SeasonYear | number): SeasonConfig {
  return SEASON_CONFIG[season as SeasonYear] ?? SEASON_CONFIG[ACTIVE_SEASON];
}

/** Coerce an arbitrary value (e.g. a stored `season` field) to a known SeasonYear. */
export function toSeasonYear(value: unknown, fallback: SeasonYear = 2026): SeasonYear {
  const n = typeof value === "number" ? value : typeof value === "string" ? parseInt(value, 10) : NaN;
  return (SEASONS as number[]).includes(n) ? (n as SeasonYear) : fallback;
}

/**
 * The "legacy" season whose Firestore docs predate season-namespacing. Its docs
 * keep their original, un-prefixed ids (season_picks/{uid}, race_picks/{uid}_{round},
 * race_results/{round}, race_classifications/{round}_{session}) and carry no
 * `season` field — so no data migration was ever needed to stand up later seasons.
 * Every season AFTER this one prefixes its doc ids with `${season}_` and writes a
 * `season` field, so seasons can never collide. This is a fixed historical fact:
 * 2026 is forever the legacy baseline; 2027 onward are already namespaced at write
 * time, so a future rollover needs no migration either. See [[season-namespacing]].
 */
export const LEGACY_SEASON: SeasonYear = 2026;

/** Doc-id prefix for a season: "" for the legacy season, `${season}_` otherwise. */
export function seasonDocPrefix(season: SeasonYear): string {
  return season === LEGACY_SEASON ? "" : `${season}_`;
}

/** True once a season's first race weekend has begun. */
export function hasSeasonStarted(season: SeasonYear, nowMs: number = Date.now()): boolean {
  const first = getSeasonConfig(season).races[0];
  if (!first) return false;
  const anchor = first.weekendStartUtc ?? first.startUtc;
  return nowMs >= new Date(anchor).getTime();
}

/**
 * The season shown on retrospective surfaces (standings, results): the latest
 * season whose race weekend has begun. Stays on the previous season through the
 * off-season gap and flips automatically at the new season's first race weekend.
 */
export function getDisplaySeason(nowMs: number = Date.now()): SeasonYear {
  const started = SEASONS.filter((s) => hasSeasonStarted(s, nowMs));
  return started.length ? started[started.length - 1] : SEASONS[0];
}

function dedupeById<T extends { id: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const item of items) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    out.push(item);
  }
  return out;
}

/** Union of every season's drivers (dedup by id), for resolving historical ids in any view. */
export const ALL_DRIVERS: Driver[] = dedupeById(SEASONS.flatMap((s) => SEASON_CONFIG[s].drivers));
/** Union of every season's constructors (dedup by id). */
export const ALL_CONSTRUCTORS: Constructor[] = dedupeById(SEASONS.flatMap((s) => SEASON_CONFIG[s].constructors));

// ═══════════════════════════════════════════════════════════════════════════
// Legacy exports — resolve to the ACTIVE season.
// Editable/current surfaces import these. Retrospective surfaces should import
// getSeasonConfig(getDisplaySeason()) (or ALL_DRIVERS/ALL_CONSTRUCTORS for
// id→name/colour lookups across seasons) instead.
// ═══════════════════════════════════════════════════════════════════════════

export const DRIVERS: Driver[] = SEASON_CONFIG[ACTIVE_SEASON].drivers;
export const CONSTRUCTORS: Constructor[] = SEASON_CONFIG[ACTIVE_SEASON].constructors;
export const RACES: Race[] = SEASON_CONFIG[ACTIVE_SEASON].races;
export const CATEGORIES: Category[] = SEASON_CONFIG[ACTIVE_SEASON].categories;
export const SEASON_ANSWERS: Record<keyof SeasonPredictions, string | null> =
  SEASON_CONFIG[ACTIVE_SEASON].seasonAnswers;

// ═══════════════════════════════════════════════════════════════════════════
// Helpers
// ═══════════════════════════════════════════════════════════════════════════

/** Converts a flag emoji (e.g. 🇦🇺) to a lowercase ISO country code (e.g. "au") */
export function flagToCC(flag: string): string {
  return [...flag]
    .map((c) => String.fromCharCode((c.codePointAt(0) ?? 0) - 0x1f1e6 + 65))
    .join("")
    .toLowerCase();
}

export function formatDate(dateStr: string): string {
  const d = new Date(dateStr + "T12:00:00Z");
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

/**
 * Format a race date in the given IANA timezone (e.g. "America/Chicago").
 * DST is handled automatically by the browser's Intl APIs.
 */
export function formatRaceDate(race: Race, timezoneName: string = "UTC"): string {
  return new Date(race.startUtc).toLocaleDateString("en-US", {
    month: "short", day: "numeric", timeZone: timezoneName,
  });
}
