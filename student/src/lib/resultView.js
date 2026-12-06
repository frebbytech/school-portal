// Small helpers for showing a student's result page. The server computes the totals,
// the percentage and the best and least subjects; the page only formats them.

const toMax = (value) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : 50;
};

/** The term's split of 100 marks, e.g. "40" and "60" (the server sends strings). */
export const scoreLimits = (session) => ({
  classMax: toMax(session?.class),
  examsMax: toMax(session?.exams),
});

/** "72%", or a dash when the server could not work one out (no subjects yet). */
export const percentText = (value) => (Number.isFinite(Number(value)) && value !== null && value !== "" ? `${Number(value)}%` : "—");

/** "Mathematics (86)", or a dash when there is no such subject yet. */
export const subjectText = (entry) => (entry?.subject ? `${entry.subject} (${entry.totalScore})` : "—");

/** A number for a progress bar: never NaN, always 0 to 100. */
export const barValue = (value) => {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : 0;
};
