// Reasons for an absence. Keep in step with common/attendanceReasons.js on the server
// (a server test fails when the lists differ).
export const ABSENCE_REASONS = [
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

const labelOf = (code) => ABSENCE_REASONS.find((r) => r.code === code)?.label || "";

/** "Sick: Malaria", "Travel", "Funeral" (an older text-only reason), or "" when none was given. */
export const reasonText = (entry) => {
  const note = typeof entry?.reason === "string" ? entry.reason.trim() : "";
  const label = labelOf(entry?.reasonCode);
  if (label && label !== "Other") return note ? `${label}: ${note}` : label;
  return note;
};

/** Whether a reason can be saved: a code is optional, but Other needs a note. */
export const reasonProblem = ({ reasonCode, reason }) =>
  reasonCode === "other" && !String(reason || "").trim() ? "Please say what the reason is." : "";
