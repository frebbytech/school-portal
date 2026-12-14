// What to say about a report-card publication's delivery. "Accepted" means the SMS provider or
// mail server took the message; whether a phone received it comes later, in the provider's
// delivery report, and email can never be confirmed. The words here must not claim more than
// the server knows.

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

export const CHANNEL_LABEL = { sms: "SMS", email: "Email" };

export const STATUS_LABEL = {
  accepted: "Accepted",
  delivered: "Delivered",
  failed: "Failed",
  skipped: "No phone / email on record",
};

/** One line per channel, e.g. "SMS: 9 delivered, 1 failed, 2 waiting for a report". */
export const tallyLines = (tally) => {
  const lines = [];
  const sms = tally?.sms;
  if (sms) {
    const bits = [];
    if (sms.delivered) bits.push(`${sms.delivered} delivered`);
    if (sms.failed) bits.push(`${sms.failed} failed`);
    if (sms.waiting) bits.push(`${sms.waiting} waiting for a report`);
    if (sms.untracked) bits.push(`${plural(sms.untracked, "text", "texts")} accepted (no report available)`);
    if (sms.skipped) bits.push(`${sms.skipped} without a phone number`);
    lines.push(`SMS: ${bits.length ? bits.join(", ") : "nothing sent"}`);
  }
  const email = tally?.email;
  if (email) {
    const bits = [];
    if (email.accepted) bits.push(`${email.accepted} accepted by the mail server (delivery cannot be confirmed)`);
    if (email.failed) bits.push(`${email.failed} failed`);
    if (email.skipped) bits.push(`${email.skipped} without an email address`);
    lines.push(`Email: ${bits.length ? bits.join(", ") : "nothing sent"}`);
  }
  return lines;
};

/** Entries to list: those that need attention first (failed, no contact, still waiting), or everyone. */
export const visibleEntries = (entries = [], showAll = false) => {
  const attention = (e) => e.status === "failed" || e.status === "skipped" || e.waiting;
  const rank = (e) => (e.status === "failed" ? 0 : e.status === "skipped" ? 1 : e.waiting ? 2 : 3);
  return entries
    .filter((e) => showAll || attention(e))
    .slice()
    .sort((a, b) => rank(a) - rank(b) || String(a.name).localeCompare(String(b.name)));
};

/** The label shown for one entry. */
export const entryStatus = (entry) => {
  if (entry.waiting) return "Accepted, waiting for a report";
  if (entry.channel === "email" && entry.status === "accepted") return "Accepted by the mail server";
  return STATUS_LABEL[entry.status] || entry.status;
};

export const hasWaiting = (details) => (details?.tally?.sms?.waiting || 0) > 0;
