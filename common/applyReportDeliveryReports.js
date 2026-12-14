// Move a report-card publication's accepted texts to their final state (delivered or failed)
// once the SMS provider has said what happened. Same rules as for staff messages
// (common/applyDeliveryReports.js): only an entry still "accepted" can change, and a pending
// answer changes nothing, so a repeated report can never be counted twice.
const ReportPublication = require("../models/reportPublicationModel");

/**
 * @param reports [{ providerId, status }]
 * @param scope   filter that pins the publication, e.g. { _id, school }
 * @returns how many entries moved to a final state
 */
async function applyReportDeliveryReports(reports, scope = {}) {
  let updated = 0;
  for (const { providerId, status } of reports.filter((r) => r.status !== "pending").slice(0, 5000)) {
    const done = await ReportPublication.updateOne(
      { ...scope, deliveries: { $elemMatch: { channel: "sms", providerId, status: "accepted" } } },
      { $set: { "deliveries.$.status": status, "deliveries.$.at": new Date() } }
    );
    updated += done.modifiedCount || 0;
  }
  return updated;
}

module.exports = { applyReportDeliveryReports };
