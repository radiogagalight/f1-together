#!/usr/bin/env node
/**
 * One-time migration: namespace the archived 2026 Firestore data by season.
 *
 * The app now stores every prediction/result under a season-namespaced doc id
 * and tags it with a `season` field, so 2027 can never overwrite 2026. This
 * script brings the existing (un-namespaced) 2026 docs up to that shape.
 *
 * What it does, per collection:
 *   season_picks/{uid}                     -> season_picks/2026_{uid}
 *   midseason_picks/{uid}                   -> midseason_picks/2026_{uid}
 *   race_picks/{uid}_{round}                -> race_picks/2026_{uid}_{round}
 *   race_results/{round}                    -> race_results/2026_{round}
 *   race_classifications/{round}_{session}  -> race_classifications/2026_{round}_{session}
 *   race_wildcards/{autoId}                 -> (id unchanged) add season: 2026
 *   wildcard_picks/{uid}_{wildcardId}       -> (id unchanged) add season: 2026
 *
 * Each migrated doc gets `season: 2026`. It is COPY-then-verify: originals are
 * left in place. Nothing is deleted. Re-running is safe (idempotent): docs that
 * already carry the new id / season field are skipped.
 *
 * ── Usage ────────────────────────────────────────────────────────────────────
 *   # 1. Dry run (default) — prints exactly what it WOULD write, no changes:
 *   node --env-file=.env.local scripts/migrate-2026-season.mjs
 *
 *   # 2. Apply the migration:
 *   node --env-file=.env.local scripts/migrate-2026-season.mjs --apply
 *
 *   # 3. Verify counts after applying:
 *   node --env-file=.env.local scripts/migrate-2026-season.mjs --verify
 *
 *   # 4. (Optional, only after you are satisfied) delete the old un-namespaced
 *   #    docs for the key-changed collections. Irreversible — make a backup /
 *   #    Firestore export first:
 *   node --env-file=.env.local scripts/migrate-2026-season.mjs --cleanup-legacy --apply
 *
 * Requires FIREBASE_SERVICE_ACCOUNT_KEY in the environment (the same var the app
 * uses). `--env-file=.env.local` loads it from this app's env file.
 */

import { initializeApp, cert, getApps } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";

const SEASON = 2026;

const args = new Set(process.argv.slice(2));
const APPLY = args.has("--apply");
const VERIFY = args.has("--verify");
const CLEANUP = args.has("--cleanup-legacy");

function log(...a) {
  console.log(...a);
}

// A doc id already belongs to a namespaced season when it starts with "<year>_".
function isNamespaced(id) {
  return /^\d{4}_/.test(id);
}

function initDb() {
  const json = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
  if (!json) {
    console.error(
      "FIREBASE_SERVICE_ACCOUNT_KEY is not set. Run with:\n" +
        "  node --env-file=.env.local scripts/migrate-2026-season.mjs [--apply|--verify]"
    );
    process.exit(1);
  }
  if (getApps().length === 0) {
    initializeApp({ credential: cert(JSON.parse(json)) });
  }
  return getFirestore();
}

/**
 * Key-changed collections: copy each legacy doc to a new `2026_`-prefixed id,
 * adding season: 2026. `newId(oldId, data)` maps the old doc id to the new one.
 */
const KEY_CHANGE = [
  {
    name: "season_picks",
    newId: (oldId) => `${SEASON}_${oldId}`,
  },
  {
    name: "midseason_picks",
    newId: (oldId) => `${SEASON}_${oldId}`,
  },
  {
    name: "race_picks",
    newId: (oldId) => `${SEASON}_${oldId}`, // oldId = {uid}_{round}
  },
  {
    name: "race_results",
    newId: (oldId) => `${SEASON}_${oldId}`, // oldId = {round}
  },
  {
    name: "race_classifications",
    newId: (oldId) => `${SEASON}_${oldId}`, // oldId = {round}_{session}
  },
];

/** Field-only collections: doc id is unchanged, just stamp season: 2026. */
const FIELD_ONLY = [{ name: "race_wildcards" }, { name: "wildcard_picks" }];

async function migrateKeyChange(db, col) {
  const snap = await db.collection(col.name).get();
  let copied = 0;
  let skipped = 0;
  for (const doc of snap.docs) {
    if (isNamespaced(doc.id)) {
      // Already a namespaced doc (2026_… from a prior run, or a 2027_… doc). Leave it.
      skipped++;
      continue;
    }
    const newId = col.newId(doc.id, doc.data());
    const target = db.collection(col.name).doc(newId);
    const existing = await target.get();
    if (existing.exists) {
      skipped++;
      continue;
    }
    const data = { ...doc.data(), season: SEASON };
    log(`  ${col.name}: ${doc.id}  ->  ${newId}`);
    if (APPLY) await target.set(data, { merge: true });
    copied++;
  }
  log(`  ${col.name}: ${copied} to copy, ${skipped} skipped (already migrated / namespaced)\n`);
  return { copied, skipped };
}

async function migrateFieldOnly(db, col) {
  const snap = await db.collection(col.name).get();
  let stamped = 0;
  let skipped = 0;
  for (const doc of snap.docs) {
    const data = doc.data();
    if (data.season != null) {
      skipped++;
      continue;
    }
    log(`  ${col.name}: ${doc.id}  +season=${SEASON}`);
    if (APPLY) await doc.ref.set({ season: SEASON }, { merge: true });
    stamped++;
  }
  log(`  ${col.name}: ${stamped} to stamp, ${skipped} already had a season\n`);
  return { stamped, skipped };
}

async function verify(db) {
  log("Verification (counts per collection):\n");
  for (const col of [...KEY_CHANGE, ...FIELD_ONLY]) {
    const snap = await db.collection(col.name).get();
    let legacy = 0;
    let s2026 = 0;
    let other = 0;
    for (const doc of snap.docs) {
      const seasonField = doc.data().season;
      if (seasonField === 2026) s2026++;
      else if (seasonField == null) legacy++;
      else other++;
    }
    log(
      `  ${col.name}: total ${snap.size} | season=2026 ${s2026} | no season (legacy) ${legacy} | other season ${other}`
    );
  }
  log("\nAfter a successful --apply, key-changed collections should show both the");
  log("legacy docs (no season) and their 2026 copies, until you run --cleanup-legacy.");
  log("Field-only collections (race_wildcards, wildcard_picks) should show 0 legacy.");
}

async function cleanupLegacy(db) {
  log("CLEANUP: deleting legacy un-namespaced docs from key-changed collections.\n");
  for (const col of KEY_CHANGE) {
    const snap = await db.collection(col.name).get();
    let deleted = 0;
    for (const doc of snap.docs) {
      if (isNamespaced(doc.id)) continue; // keep namespaced docs
      // Only delete a legacy doc once its 2026 copy exists.
      const copy = await db.collection(col.name).doc(col.newId(doc.id, doc.data())).get();
      if (!copy.exists) {
        log(`  ${col.name}: SKIP ${doc.id} (no 2026_ copy yet — run the migration first)`);
        continue;
      }
      log(`  ${col.name}: delete legacy ${doc.id}`);
      if (APPLY) await doc.ref.delete();
      deleted++;
    }
    log(`  ${col.name}: ${deleted} legacy docs ${APPLY ? "deleted" : "to delete"}\n`);
  }
}

async function main() {
  const db = initDb();
  log(`\n=== 2026 season migration ${APPLY ? "(APPLY)" : "(DRY RUN — no writes)"} ===\n`);

  if (VERIFY) {
    await verify(db);
    return;
  }
  if (CLEANUP) {
    await cleanupLegacy(db);
    if (!APPLY) log("Dry run — re-run with --apply to actually delete.");
    return;
  }

  log("Key-changed collections (copy to 2026_ ids):\n");
  for (const col of KEY_CHANGE) await migrateKeyChange(db, col);

  log("Field-only collections (stamp season=2026):\n");
  for (const col of FIELD_ONLY) await migrateFieldOnly(db, col);

  if (!APPLY) {
    log("Dry run complete. No changes written. Re-run with --apply to migrate.");
  } else {
    log("Migration applied. Run with --verify to check counts.");
  }
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
