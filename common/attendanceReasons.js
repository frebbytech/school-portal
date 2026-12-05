// Reasons a student can be marked absent. A fixed list gives the same wording every time,
// so absences can be counted by reason. "other" needs a written explanation; every reason
// may carry a short note. The same codes are in client/src/lib/absenceReasons.js and
// student/src/lib/absenceReasons.js (a test keeps the three lists identical).
const ABSENCE_REASONS = [
  { code: "sick", label: "Sick" },
  { code: "medical", label: "Medical appointment" },
  { code: "family", label: "Family matter" },
  { code: "bereavement", label: "Bereavement" },
  { code: "travel", label: "Travel" },
  { code: "transport", label: "Transport problem" },
  { code: "weather", label: "Weather" },
  { code: "religious", label: "Religious observance" },
  { code: "suspension", label: "Suspension" },
  { code: "other", label: "Other" },
];
const CODES = new Set(ABSENCE_REASONS.map((r) => r.code));
const MAX_NOTE_LENGTH = 200;

/**
 * The reason fields to store for one register entry, or null when they are not acceptable.
 * - Not absent: no reason at all.
 * - A code from the list, with an optional note (at most 200 characters).
 * - "other" must come with a note.
 * - Older clients send only text: that is kept as "other" with that text.
 */
const normalizeReason = ({ status, reasonCode, reason }) => {
  if (status !== "Absent") return { reasonCode: "", reason: "" };
  const note = reason ?? "";
  const code = reasonCode ?? "";
  if (typeof note !== "string" || typeof code !== "string") return null;
  const text = note.trim();
  if (text.length > MAX_NOTE_LENGTH) return null;
  if (code === "") return text ? { reasonCode: "other", reason: text } : { reasonCode: "", reason: "" };
  if (!CODES.has(code)) return null;
  if (code === "other" && !text) return null;
  return { reasonCode: code, reason: text };
};

module.exports = { ABSENCE_REASONS, MAX_NOTE_LENGTH, normalizeReason };
