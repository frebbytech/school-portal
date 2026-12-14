// Sending published report cards (SMS and/or email) and saying truthfully what happened.
//
// Before, every publish answered "ok" even when the SMS provider or the mail server had
// refused every message (the senders log and swallow their errors), and one failing
// message could turn a mostly-successful batch into an error. Here each message is
// attempted on its own and counted: sent, failed, or skipped (no phone / email on record).
// Pure apart from the injected `send` and `prepare` functions, so it is easy to test.

const { providerIdsFrom } = require("./deliveryReports");

const CHANNELS = { sms: ["sms"], email: ["email"], both: ["sms", "email"] };
// A provider can answer HTTP 200 and still say it refused ({ status: "error" }).
const REFUSED = new Set(["error", "failed", "fail", "rejected"]);
const refused = (out) =>
  out === undefined || out === null || out === false || (typeof out === "object" && REFUSED.has(String(out.status).toLowerCase()));

const channelsFor = (type) => CHANNELS[type] || null;

const nameOf = (r) => r?.fullName || r?.indexnumber || "A student";

const LABEL = { sms: "SMS", email: "Email" };
const MISSING = { sms: "without a phone number", email: "without an email address" };

/**
 * Attempts every message and returns the per-message outcomes.
 *   results  report objects (fullName, indexnumber, phonenumber, email, report_id, ...)
 *   send     { sms(result) -> value | undefined, mail(result) -> value | undefined }
 *            (undefined means "not sent", which is what the senders return on failure)
 *   prepare  async (results) -> array of report_id whose PDF exists (needed for email)
 *   limit    optional concurrency limiter, (fn) => Promise
 *   onProgress  optional, called after each message with ({ done, total })
 *   wanted   optional Map of String(result._id) -> Set of channels. When given, only those
 *            student/channel pairs are attempted (used to resend to the ones that failed).
 * Each outcome is { channel, result, status, providerId? }; providerId is the SMS provider's
 * id for an accepted text, so its delivery report can be matched later.
 */
async function deliverReports({ results, type, send, prepare, limit = (fn) => fn(), onProgress = () => {}, wanted = null }) {
  const channels = channelsFor(type);
  if (!channels) throw new Error(`Unknown publish type: ${type}`);
  const isWanted = (channel, result) => !wanted || Boolean(wanted.get(String(result?._id))?.has(channel));

  let ready = new Set();
  if (channels.includes("email")) {
    try {
      // Only people who can receive it need their PDF made.
      ready = new Set(
        await prepare(results.filter((r) => r?.email && String(r.email).trim() && isWanted("email", r)))
      );
    } catch {
      ready = new Set();
    }
  }

  const attempt = async (channel, result) => {
    const address = channel === "sms" ? result?.phonenumber : result?.email;
    if (!address || !String(address).trim()) return { status: "skipped" };
    if (channel === "email" && !ready.has(result?.report_id)) return { status: "failed" };
    try {
      const out = await (channel === "sms" ? send.sms(result) : send.mail(result));
      if (refused(out)) return { status: "failed" };
      return { status: "sent", providerId: channel === "sms" ? providerIdsFrom(out)[0] || null : null };
    } catch {
      return { status: "failed" };
    }
  };

  const pairs = [];
  for (const result of results) for (const channel of channels) if (isWanted(channel, result)) pairs.push([result, channel]);
  const total = pairs.length;
  let done = 0;
  const tasks = [];
  for (const [result, channel] of pairs) {
    tasks.push(
      limit(async () => {
        const outcome = { channel, result, ...(await attempt(channel, result)) };
        done += 1;
        try {
          onProgress({ done, total });
        } catch {
          // a progress listener must never stop the sending
        }
        return outcome;
      })
    );
  }
  return Promise.all(tasks);
}

/** Counts per channel, who missed out, and a sentence for the screen. */
function summarizeDelivery(outcomes, { total, type }) {
  const channels = channelsFor(type) || [];
  const counts = {};
  for (const ch of channels) counts[ch] = { sent: 0, failed: 0, skipped: 0 };
  const failedNames = new Set();
  const skippedNames = new Set();

  for (const { channel, result, status } of outcomes) {
    counts[channel][status] += 1;
    if (status === "failed") failedNames.add(nameOf(result));
    if (status === "skipped") skippedNames.add(nameOf(result));
  }

  const sentAny = channels.some((ch) => counts[ch].sent > 0);
  const attemptedAny = channels.some((ch) => counts[ch].sent + counts[ch].failed > 0);

  const parts = channels.map((ch) => {
    const c = counts[ch];
    const bits = [`${c.sent} sent`];
    if (c.failed) bits.push(`${c.failed} failed`);
    if (c.skipped) bits.push(`${c.skipped} ${MISSING[ch]}`);
    return `${LABEL[ch]}: ${bits.join(", ")}`;
  });

  const cap = (set) => [...set].slice(0, 20);
  return {
    total,
    ...counts,
    failedNames: cap(failedNames),
    skippedNames: cap(skippedNames),
    delivered: sentAny,
    // Nothing went out although something was tried: the provider or mail server is the problem.
    allFailed: attemptedAny && !sentAny,
    // Nothing could even be tried: nobody has the contact detail needed.
    nobodyReachable: !attemptedAny,
    message: `Report cards for ${total} student${total === 1 ? "" : "s"}. ${parts.join(". ")}.`,
  };
}

/** Message for the two failing cases, so the screen shows a reason instead of "ok". */
function failureMessage(summary, type) {
  if (summary.allFailed) {
    return `None of the reports could be sent (${summary.message.replace(/^Report cards for [^.]*\. /, "")}) Check the SMS or email settings and try again.`;
  }
  const what = type === "email" ? "an email address" : type === "sms" ? "a phone number" : "a phone number or email address";
  return summary.total === 1
    ? `This student has no ${what.replace(/^an? /, "")} on record, so nothing was sent.`
    : `None of the ${summary.total} students has ${what} on record, so nothing was sent.`;
}

// --- The per-student record --------------------------------------------------------------
// One entry per student and channel, saved on the publication so the screen can say who got
// what, check the SMS provider later, and resend to just the ones that failed.
//   status: "accepted" (the provider or mail server took it), "delivered" / "failed" (the SMS
//   provider said so later, or it was refused at once), "skipped" (no phone number / email).

/** Outcomes -> entries to store. Pure. */
function toEntries(outcomes, now = new Date()) {
  return outcomes.map(({ channel, result, status, providerId }) => ({
    examination: result?._id,
    name: nameOf(result),
    indexnumber: result?.indexnumber || undefined,
    channel,
    status: status === "sent" ? "accepted" : status,
    ...(providerId ? { providerId } : {}),
    at: now,
  }));
}

/**
 * Counts for the screen, per channel. For SMS, "waiting" are accepted texts whose delivery
 * report can still be asked for, and "untracked" are accepted texts the provider gave no id
 * for (nothing to check). Email can only ever be "accepted": a mail server does not tell us
 * whether it reached the inbox.
 */
function tallyEntries(entries = []) {
  const out = {};
  for (const e of entries) {
    const c = (out[e.channel] ||= { accepted: 0, delivered: 0, failed: 0, skipped: 0, waiting: 0, untracked: 0 });
    c[e.status] = (c[e.status] || 0) + 1;
    if (e.channel === "sms" && e.status === "accepted") c[e.providerId ? "waiting" : "untracked"] += 1;
  }
  return out;
}

/** The entries that can be tried again: refused outright, or reported failed later. */
const failedEntries = (entries = []) => entries.filter((e) => e.status === "failed");

/** What a resend needs: [{ examination, channels }] and the publish type that covers them. */
function resendPlan(entries = []) {
  const byStudent = new Map();
  for (const e of failedEntries(entries)) {
    const key = String(e.examination);
    if (!byStudent.has(key)) byStudent.set(key, new Set());
    byStudent.get(key).add(e.channel);
  }
  const only = [...byStudent].map(([examination, channels]) => ({ examination, channels: [...channels] }));
  const all = new Set(only.flatMap((o) => o.channels));
  const type = all.has("sms") && all.has("email") ? "both" : all.has("email") ? "email" : all.has("sms") ? "sms" : null;
  return { only, type };
}

module.exports = {
  channelsFor,
  deliverReports,
  summarizeDelivery,
  failureMessage,
  toEntries,
  tallyEntries,
  failedEntries,
  resendPlan,
};
