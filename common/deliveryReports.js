// Delivery reports for SMS: what the provider says happened AFTER it accepted a message.
//
// A successful answer from the SMS provider only means it accepted the message for sending.
// Whether the phone received it is told later, in a delivery report (the provider calls us,
// see routes/deliveryReportRoute.js). These helpers are pure so they can be tested.
//
// Providers differ in field names, so reading their answers is deliberately tolerant. If your
// provider uses other names, add them to ID_KEYS / STATUS_KEYS below.

const ID_KEYS = ["id", "ID", "uuid", "message_id", "messageId", "msgid", "msg_id", "sms_id", "smsId"];
const STATUS_KEYS = ["message_status", "status", "delivery_status", "deliveryStatus", "state", "dlr_status"];

const DELIVERED = new Set(["delivered", "delivrd", "success", "successful", "received", "sent_delivered"]);
const FAILED = new Set([
  "failed", "fail", "undelivered", "undeliv", "rejected", "rejectd", "expired", "expird",
  "error", "unknown_subscriber", "absent_subscriber", "blocked", "deleted", "invalid",
  "not_delivered", "prohibited", // Arkesel's words for a message that did not arrive
]);

const idOf = (obj) => {
  for (const key of ID_KEYS) {
    const value = obj?.[key];
    if ((typeof value === "string" || typeof value === "number") && String(value).trim()) {
      return String(value).trim().slice(0, 200);
    }
  }
  return null;
};

/** "DELIVRD", "Delivered", "failed" -> "delivered" | "failed" | "pending" */
const normalizeStatus = (raw) => {
  const word = String(raw ?? "").trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (DELIVERED.has(word)) return "delivered";
  if (FAILED.has(word)) return "failed";
  return "pending";
};

// Every object inside `value` (to a small depth) that carries a message id.
const withIds = (value, depth = 0, out = []) => {
  if (depth > 4 || value === null || typeof value !== "object") return out;
  if (Array.isArray(value)) {
    value.forEach((item) => withIds(item, depth + 1, out));
    return out;
  }
  if (idOf(value)) out.push(value);
  Object.values(value).forEach((child) => withIds(child, depth + 1, out));
  return out;
};

/**
 * The message ids found in the provider's answer to a send request, so the delivery reports
 * that come later can be matched to this message. Returns [] when the answer carries none.
 */
const providerIdsFrom = (response) => {
  const seen = new Set();
  const ids = [];
  for (const item of withIds(response)) {
    const id = idOf(item);
    if (id && !seen.has(id)) {
      seen.add(id);
      ids.push(id);
    }
  }
  return ids.slice(0, 5000);
};

/** A delivery-report request body -> [{ providerId, status }] (one report or many). */
const parseReports = (body) =>
  withIds(body)
    .map((item) => {
      const statusKey = STATUS_KEYS.find((k) => item[k] !== undefined);
      return { providerId: idOf(item), status: normalizeStatus(statusKey ? item[statusKey] : undefined), known: Boolean(statusKey) };
    })
    .filter((r) => r.providerId && r.known)
    .map(({ providerId, status }) => ({ providerId, status }));

/**
 * Arkesel's answer to a status look-up (POST /api/v2/sms/message-reports) is
 *   { status: "success", data: { "<message id>": { message_status: "DELIVERED", receiver, message, ... }, ... } }
 * with the message id as the KEY of each entry. The status of one message is in `message_status`
 * (the top-level `status` is only "success" for the whole request). Returns [{ providerId, status }]
 * for every entry that names a status; anything else in the answer is ignored.
 */
const entryStatus = (entry) => {
  const key = STATUS_KEYS.find((k) => entry[k] !== undefined && entry[k] !== null);
  return key === undefined ? undefined : entry[key];
};

const parseLookup = (body) => {
  const data = body?.data;
  if (!data || typeof data !== "object" || Array.isArray(data)) return [];
  return Object.entries(data)
    .filter(([, entry]) => entry && typeof entry === "object" && entryStatus(entry) !== undefined)
    .map(([providerId, entry]) => ({ providerId: String(providerId).slice(0, 200), status: normalizeStatus(entryStatus(entry)) }));
};

/** Counts for one message: how many were tracked and what is known about them. */
const tally = (deliveries) => {
  const list = Array.isArray(deliveries) ? deliveries : [];
  const delivered = list.filter((d) => d?.status === "delivered").length;
  const failed = list.filter((d) => d?.status === "failed").length;
  return { tracked: list.length, delivered, failed, pending: list.length - delivered - failed };
};

module.exports = { providerIdsFrom, parseReports, parseLookup, normalizeStatus, tally };
