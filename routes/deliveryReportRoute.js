const router = require("express").Router();
const crypto = require("crypto");
const asyncHandler = require("express-async-handler");
const Message = require("../models/messageModel");
const { parseReports } = require("../common/deliveryReports");
const { logger } = require("../common/logger");

/**
 * SMS delivery reports. The SMS provider calls this address AFTER it has tried to deliver a
 * message, saying whether the phone received it. No login can be used (the caller is the
 * provider), so the request must carry a shared secret:
 *
 *   POST /api/frebbys/v1/delivery-reports/sms?key=<DELIVERY_WEBHOOK_SECRET>
 *   (or the header  x-webhook-secret: <DELIVERY_WEBHOOK_SECRET>)
 *
 * With no DELIVERY_WEBHOOK_SECRET set the route does not exist (404), so nothing is open by
 * accident. Reports for ids this API never sent are ignored. A final state (delivered or
 * failed) is never changed by a later report, and a repeated report is counted once, so a
 * provider that retries cannot inflate the counts. Always answers 200 for a valid key so the
 * provider does not retry forever.
 */
const sameSecret = (given, expected) => {
  const a = Buffer.from(String(given ?? ""));
  const b = Buffer.from(String(expected));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

router.post(
  "/sms",
  asyncHandler(async (req, res) => {
    const expected = process.env.DELIVERY_WEBHOOK_SECRET;
    if (!expected) return res.status(404).json("Not found.");
    const given = req.get("x-webhook-secret") || req.query.key;
    if (!sameSecret(given, expected)) return res.status(401).json("Unauthorized.");

    const reports = parseReports(req.body).filter((r) => r.status !== "pending");
    let updated = 0;
    for (const { providerId, status } of reports.slice(0, 5000)) {
      // Only an entry still waiting (accepted) can move to its final state
      const done = await Message.updateOne(
        { deliveries: { $elemMatch: { providerId, status: "accepted" } } },
        { $set: { "deliveries.$.status": status, "deliveries.$.at": new Date() }, $inc: { [`tally.${status}`]: 1 } }
      );
      updated += done.modifiedCount || 0;
    }
    if (reports.length && !updated) logger.info("delivery report matched no message", { reports: reports.length });
    res.status(200).json({ updated });
  })
);

module.exports = router;
