const { ABSENCE_REASONS } = require("./attendanceReasons");

const NO_REASON = { code: "", label: "No reason given" };

// A register entry's reason code. Reasons saved before the fixed list have text and no
// code: they count as "other".
const codeOf = (entry) => entry.reasonCode || (typeof entry.reason === "string" && entry.reason.trim() ? "other" : "");

/**
 * Counts absences by reason from class registers.
 * registers: [{ level, status: [{ _id, fullName, status, reasonCode, reason }] }]
 * levelNames: { [levelId]: "Class 1A" }
 */
const summarizeAbsences = (registers, levelNames = {}) => {
  const reasons = [...ABSENCE_REASONS, NO_REASON];
  const byReason = new Map(reasons.map((r) => [r.code, { ...r, count: 0 }]));
  const byLevel = new Map();
  const byStudent = new Map();
  const totals = { days: 0, marked: 0, present: 0, absent: 0, withReason: 0, noReason: 0 };

  for (const register of registers || []) {
    totals.days += 1;
    const levelId = String(register.level);
    for (const entry of register.status || []) {
      if (entry?.status !== "Present" && entry?.status !== "Absent") continue;
      totals.marked += 1;
      if (entry.status === "Present") {
        totals.present += 1;
        continue;
      }
      totals.absent += 1;
      const code = byReason.has(codeOf(entry)) ? codeOf(entry) : "other";
      byReason.get(code).count += 1;
      if (code) totals.withReason += 1;
      else totals.noReason += 1;

      const level = byLevel.get(levelId) || { levelId, levelName: levelNames[levelId] || "", absent: 0, byReason: {} };
      level.absent += 1;
      level.byReason[code] = (level.byReason[code] || 0) + 1;
      byLevel.set(levelId, level);

      const key = String(entry._id);
      const student = byStudent.get(key) || { _id: key, fullName: entry.fullName || "", levelName: levelNames[levelId] || "", absent: 0 };
      student.absent += 1;
      byStudent.set(key, student);
    }
  }

  return {
    totals,
    byReason: [...byReason.values()],
    byLevel: [...byLevel.values()].sort((a, b) => b.absent - a.absent || a.levelName.localeCompare(b.levelName)),
    topStudents: [...byStudent.values()].sort((a, b) => b.absent - a.absent || a.fullName.localeCompare(b.fullName)).slice(0, 10),
  };
};

module.exports = { summarizeAbsences, codeOf };
