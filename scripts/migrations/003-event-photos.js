/**
 * Migration 003: move event photos out of the event records.
 *
 *   MIGRATE_MONGO_URL="..." node scripts/migrations/003-event-photos.js          # dry run
 *   MIGRATE_MONGO_URL="..." node scripts/migrations/003-event-photos.js --apply  # change data
 *
 * Why: events used to keep their photo inside the record as a base64 "data:" address (up to
 * 500 KB each), so every event list sent all the photos. New events keep only the address of
 * an uploaded file. This uploads each old inline photo to storage (folder "events") and
 * replaces the inline copy with the file's address.
 *
 * Dry run (default) lists how many events are affected and how large their photos are.
 * With --apply each event is handled on its own: the photo is uploaded FIRST and the record is
 * changed only after the upload worked, so a failure leaves that event as it was. Running it
 * twice is safe (events that already hold an address are skipped).
 * Needs the same storage settings as the API (FIREBASE_* in .env).
 *
 * TAKE A BACKUP FIRST. Rollback: restore the backup (the old photos are not deleted from it).
 */
require("dotenv").config();
const mongoose = require("mongoose");
const { uploadBase64Image } = require("../../config/uploadFile");

const url = process.env.MIGRATE_MONGO_URL;
const apply = process.argv.includes("--apply");

if (!url) {
  console.error("Set MIGRATE_MONGO_URL.");
  process.exit(1);
}

const EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" };

// "data:image/png;base64,AAAA" -> { type: "image/png", data: "AAAA" } (null if not an image data address)
const parseInline = (value) => {
  const m = /^data:(image\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/i.exec(String(value || ""));
  return m ? { type: m[1].toLowerCase(), data: m[2].replace(/\s/g, "") } : null;
};

(async () => {
  const connection = await mongoose.createConnection(url, { autoIndex: false, autoCreate: false }).asPromise();
  const events = connection.db.collection("events");
  const rows = await events.find({ album: /^data:/ }).project({ title: 1, album: 1 }).toArray();

  const bytes = rows.reduce((sum, e) => sum + String(e.album).length, 0);
  console.log(`${rows.length} event(s) hold an inline photo, about ${(bytes / 1048576).toFixed(1)} MB in total.`);

  let moved = 0;
  let skipped = 0;
  let failed = 0;
  for (const e of rows) {
    const parsed = parseInline(e.album);
    if (!parsed) {
      skipped += 1;
      console.log(`  skip  ${e._id} "${e.title}": not an image data address`);
      continue;
    }
    if (!apply) {
      console.log(`  would move ${e._id} "${e.title}" (${parsed.type}, ${(parsed.data.length / 1024).toFixed(0)} KB)`);
      continue;
    }
    try {
      const ext = EXT[parsed.type] || "img";
      const address = await uploadBase64Image(parsed.data, `${e._id}-${Date.now()}.${ext}`, "events");
      await events.updateOne({ _id: e._id, album: e.album }, { $set: { album: address } });
      moved += 1;
      console.log(`  moved ${e._id} "${e.title}"`);
    } catch (err) {
      failed += 1;
      console.error(`  FAILED ${e._id} "${e.title}": ${err.message}`);
    }
  }

  console.log(apply ? `Done: ${moved} moved, ${skipped} skipped, ${failed} failed.` : "Dry run only. Add --apply to move them.");
  await connection.close();
  process.exit(failed ? 1 : 0);
})();
