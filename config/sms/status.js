const axios = require("axios");
const { logger } = require("../../common/logger");
const { parseLookup } = require("../../common/deliveryReports");

// Ask the SMS provider what happened to messages it accepted (Arkesel's "Batch SMS Report":
// POST /api/v2/sms/message-reports with { msg_ids: [up to 1000 ids] }, api-key header).
// SMS_REPORT_URL overrides the address; otherwise it is the sending address's own host.
const BATCH = 1000;

const reportUrl = () => {
  if (process.env.SMS_REPORT_URL) return process.env.SMS_REPORT_URL;
  if (!process.env.SMS_URL) return null;
  try {
    return `${new URL(process.env.SMS_URL).origin}/api/v2/sms/message-reports`;
  } catch {
    return null;
  }
};

/**
 * @returns { ok: true, reports: [{ providerId, status }] } or { ok: false } when the provider
 * could not be asked (not configured, refused, unreachable). Never throws.
 */
async function fetchSmsStatuses(ids) {
  const url = reportUrl();
  if (!url || !process.env.SMS_API_KEY) return { ok: false };
  const reports = [];
  try {
    for (let i = 0; i < ids.length; i += BATCH) {
      const res = await axios({
        method: "POST",
        url,
        headers: { "api-key": process.env.SMS_API_KEY },
        data: { msg_ids: ids.slice(i, i + BATCH) },
        timeout: 15000,
      });
      reports.push(...parseLookup(res.data));
    }
    return { ok: true, reports };
  } catch (error) {
    logger.error("SMS status could not be fetched", { err: error });
    return { ok: false };
  }
}

module.exports = { fetchSmsStatuses, reportUrl };
