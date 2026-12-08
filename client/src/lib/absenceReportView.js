// Small helpers for the absences-by-reason report. The server does the counting.

/** "42%" of a whole, or a dash when there is nothing to divide by. */
export const share = (part, whole) => (whole > 0 ? `${Math.round((part / whole) * 100)}%` : "—");

/** The reason a class gave most often (ignoring "no reason"), e.g. "Sick (4)". */
export const topReason = (byReason = {}, labels = {}) => {
  const [code, count] = Object.entries(byReason)
    .filter(([key]) => key !== "")
    .sort((a, b) => b[1] - a[1])[0] || [];
  return code ? `${labels[code] || code} (${count})` : "—";
};

/** Whether a from/to pair can be asked for (either may be blank: the server uses the term). */
export const periodProblem = (from, to) => {
  if (from && to && from > to) return "The start date must not be after the end date.";
  if (from && to && (new Date(to) - new Date(from)) / 86400000 > 366) return "Choose a period of at most one year.";
  return "";
};

/** Rows for the "by class" download: one row per class, one column per reason. */
export const classRows = (data) => {
  const reasons = data?.byReason || [];
  return [
    ["Class", "Absences", ...reasons.map((r) => r.label)],
    ...(data?.byLevel || []).map((l) => [l.levelName || "Class", l.absent, ...reasons.map((r) => l.byReason?.[r.code] || 0)]),
    ["All classes", data?.totals?.absent ?? 0, ...reasons.map((r) => r.count)],
  ];
};

/** Rows for the "most absences" download. */
export const studentRows = (data) => [
  ["Student", "Class", "Days absent"],
  ...(data?.topStudents || []).map((s) => [s.fullName, s.levelName, s.absent]),
];

/** A file name that says what and when: absence-by-class-2026-09-01-to-2026-12-15.csv */
export const fileName = (what, range) => {
  const day = (d) => (d ? new Date(d).toISOString().slice(0, 10) : "");
  const span = range ? `-${day(range.from)}-to-${day(range.to)}` : "";
  return `absence-${what}${span}.csv`;
};
