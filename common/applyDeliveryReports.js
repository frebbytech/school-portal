// Move accepted messages to their final state (delivered or failed) once the SMS provider has
// said what happened, whether it told us (routes/deliveryReportRoute.js) or we asked it
// (config/sms/status.js). Only an entry still waiting ("accepted") can change, and a pending
// answer changes nothing, so a repeated or late report can never inflate the counts.
const Message = require("../models/messageModel");

/**
 * @param reports [{ providerId, status }]
 * @param scope extra filter, e.g. { _id, school } to touch one school's message only
 * @returns how many entries moved to a final state
 */
async function applyDeliveryReports(reports, scope = {}) {
  let updated = 0;
  for (const { providerId, status } of reports.filter((r) => r.status !== "pending").slice(0, 5000)) {
    const done = await Message.updateOne(
      { ...scope, deliveries: { $elemMatch: { providerId, status: "accepted" } } },
      { $set: { "deliveries.$.status": status, "deliveries.$.at": new Date() }, $inc: { [`tally.${status}`]: 1 } }
    );
    updated += done.modifiedCount || 0;
  }
  return updated;
}

module.exports = { applyDeliveryReports };
