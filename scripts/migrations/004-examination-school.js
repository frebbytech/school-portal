/**
 * Migration 004: give every examination record its school.
 *
 *   MIGRATE_MONGO_URL="..." node scripts/migrations/004-examination-school.js          # dry run
 *   MIGRATE_MONGO_URL="..." node scripts/migrations/004-examination-school.js --apply  # fill them in
 *
 * Records made before Stage 7/8, and those made by starting a new term or promoting a class
 * (until this fix), have no `school`. Publishing report cards looked records up by school, so it
 * said "No results have been entered ... nothing to publish" for them. Publishing now accepts
 * them, and the two routes that made them now set the school; this fills in the existing ones
 * from their class (the class's school is the record's school).
 *
 * Dry run (default) only reports. With --apply it sets `school` on records that have none and
 * whose class has a school. It never changes a record that already has a school, and a record
 * whose class is missing or has no school is listed and left alone. Safe to run twice.
 *
 * Rollback: nothing needs undoing; the value is the class's own school.
 */
require("dotenv").config();
const mongoose = require("mongoose");

const url = process.env.MIGRATE_MONGO_URL;
const apply = process.argv.includes("--apply");

if (!url) {
  console.error("Set MIGRATE_MONGO_URL.");
  process.exit(1);
}

(async () => {
  const connection = await mongoose.createConnection(url, { autoIndex: false, autoCreate: false }).asPromise();
  const exams = connection.db.collection("examinations");
  const levels = connection.db.collection("levels");

  const missing = { school: { $in: [null] } }; // null also matches a missing field
  const perLevel = await exams.aggregate([{ $match: missing }, { $group: { _id: "$level", n: { $sum: 1 } } }]).toArray();
  const total = perLevel.reduce((sum, row) => sum + row.n, 0);
  if (total === 0) {
    console.log("Every examination record already has a school. Nothing to do.");
    return connection.close();
  }

  const levelDocs = await levels.find({ _id: { $in: perLevel.map((r) => r._id) } }, { projection: { school: 1 } }).toArray();
  const schoolOf = new Map(levelDocs.map((l) => [String(l._id), l.school]));

  let fixable = 0;
  const orphans = [];
  for (const { _id, n } of perLevel) {
    if (schoolOf.get(String(_id))) fixable += n;
    else orphans.push({ level: _id, records: n });
  }
  console.log(`${total} examination record(s) have no school; ${fixable} can be filled in from their class.`);
  orphans.forEach((o) => console.log(` - class ${o.level}: ${o.records} record(s), class missing or without a school; left alone`));

  if (!apply) {
    console.log("\nDry run only. Nothing was changed. Take a backup, then re-run with --apply.");
    return connection.close();
  }

  let updated = 0;
  for (const { _id } of perLevel) {
    const school = schoolOf.get(String(_id));
    if (!school) continue;
    const done = await exams.updateMany({ level: _id, ...missing }, { $set: { school } });
    updated += done.modifiedCount;
  }
  console.log(`\nSet the school on ${updated} examination record(s).`);
  await connection.close();
})().catch((error) => {
  console.error("Migration failed:", error.message);
  process.exit(1);
});
