// What to say about a message's delivery. "Accepted" means the SMS provider or mail server took
// the message. Whether a phone received it comes later, in the provider's delivery report;
// email cannot be confirmed at all. The words here must never claim more than the server knows.

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/** The status badge text for a message. */
export const statusLabel = (message) => (message?.active ? "Accepted for delivery" : "Not sent");

/** True when some SMS of this message are still "accepted" with no final report, so a check can change something. */
export const hasWaitingReports = (message) => {
  const t = message?.tally;
  if (!message?.sent?.sms || !t?.tracked) return false;
  return t.tracked - (Number(t.delivered) || 0) - (Number(t.failed) || 0) > 0;
};

/** Lines for the message dialog, e.g. "SMS: accepted for 12 phone numbers; 9 delivered, 1 failed, 2 awaiting a report". */
export const deliveryLines = (message) => {
  const sent = message?.sent;
  if (!sent) return [];
  const lines = [];

  if (sent.sms) {
    const accepted = `SMS: accepted for ${plural(sent.sms, "phone number", "phone numbers")}`;
    const t = message?.tally;
    if (!t || !t.tracked) {
      lines.push(`${accepted}. No delivery report is available for this message.`);
    } else {
      const delivered = Number(t.delivered) || 0;
      const failed = Number(t.failed) || 0;
      const waiting = Math.max(0, t.tracked - delivered - failed);
      const parts = [`${delivered} delivered`];
      if (failed) parts.push(`${failed} failed`);
      if (waiting) parts.push(`${waiting} awaiting a report`);
      lines.push(`${accepted}; ${parts.join(", ")}.`);
    }
  }

  if (sent.email) {
    lines.push(
      `Email: accepted by the mail server for ${plural(sent.email, "address", "addresses")}. Whether it reached an inbox cannot be confirmed.`
    );
  }
  return lines;
};
