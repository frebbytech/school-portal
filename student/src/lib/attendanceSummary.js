import dayjs from "@/lib/dates";
import { reasonText } from "@/lib/absenceReasons";

// A student's attendance for the term, worked out from the class registers the server
// returns (one register per school day, each holding entries { _id, status }).
// Only "Present" and "Absent" count: an unmarked entry is neither, so it cannot lower a rate.
export const summarizeAttendance = (registers, studentId) => {
  const days = [];
  for (const register of Array.isArray(registers) ? registers : []) {
    const entry = (register?.status || []).find((e) => String(e?._id) === String(studentId));
    const date = dayjs(register?.date);
    if (!entry || !date.isValid()) continue;
    if (entry.status !== "Present" && entry.status !== "Absent") continue;
    days.push({ date, present: entry.status === "Present", reason: reasonText(entry) });
  }
  days.sort((a, b) => a.date.valueOf() - b.date.valueOf());

  const present = days.filter((d) => d.present).length;
  const absent = days.length - present;

  const months = new Map();
  for (const d of days) {
    const key = d.date.format("YYYY-MM");
    const m = months.get(key) || { key, label: d.date.format("MMM YYYY"), present: 0, total: 0 };
    m.total += 1;
    if (d.present) m.present += 1;
    months.set(key, m);
  }

  let streak = 0; // consecutive recorded days present, counting back from the latest
  for (let i = days.length - 1; i >= 0 && days[i].present; i--) streak += 1;

  return {
    // every marked day, oldest first (the History tab lists these)
    days: days.map((d) => ({ date: d.date, present: d.present, reason: d.reason })),
    recorded: days.length,
    present,
    absent,
    percent: days.length ? Math.round((present / days.length) * 1000) / 10 : null,
    months: [...months.values()].map((m) => ({ ...m, percent: Math.round((m.present / m.total) * 1000) / 10 })),
    recentAbsences: days.filter((d) => !d.present).slice(-8).reverse().map((d) => ({ date: d.date, reason: d.reason })),
    streak,
  };
};
