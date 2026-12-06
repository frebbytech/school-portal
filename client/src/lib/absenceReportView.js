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
