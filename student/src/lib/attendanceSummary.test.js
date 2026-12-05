import { summarizeAttendance } from "./attendanceSummary";

const reg = (date, ...entries) => ({ date, status: entries.map(([_id, status]) => ({ _id, status })) });

describe("summarizeAttendance", () => {
  const registers = [
    reg("2026-09-02", ["me", "Present"], ["you", "Absent"]),
    { date: "2026-09-03", status: [{ _id: "me", status: "Absent", reasonCode: "sick", reason: " Malaria " }] },
    reg("2026-10-01", ["me", "Present"]),
    reg("2026-10-02", ["me", "Present"]),
    reg("2026-10-03", ["me", ""]), // not marked: counts as nothing
    reg("2026-10-04", ["you", "Present"]), // I am not in this register
  ];

  it("counts only this student's marked days", () => {
    const s = summarizeAttendance(registers, "me");
    expect(s).toMatchObject({ recorded: 4, present: 3, absent: 1, percent: 75, streak: 2 });
  });

  it("lists every marked day, oldest first, with the reason", () => {
    const s = summarizeAttendance(registers, "me");
    expect(s.days.map((d) => [d.date.format("YYYY-MM-DD"), d.present, d.reason])).toEqual([
      ["2026-09-02", true, ""],
      ["2026-09-03", false, "Sick: Malaria"],
      ["2026-10-01", true, ""],
      ["2026-10-02", true, ""],
    ]);
  });

  it("groups by month and lists recent absences newest first", () => {
    const s = summarizeAttendance(registers, "me");
    expect(s.months.map((m) => [m.label, m.present, m.total, m.percent])).toEqual([
      ["Sep 2026", 1, 2, 50],
      ["Oct 2026", 2, 2, 100],
    ]);
    expect(s.recentAbsences.map((a) => [a.date.format("YYYY-MM-DD"), a.reason])).toEqual([["2026-09-03", "Sick: Malaria"]]);
  });

  it("has no percentage when nothing is recorded, and tolerates bad input", () => {
    expect(summarizeAttendance([], "me").percent).toBeNull();
    expect(summarizeAttendance(null, "me").recorded).toBe(0);
    expect(summarizeAttendance([{ date: "nope", status: [{ _id: "me", status: "Present" }] }, {}], "me").recorded).toBe(0);
  });
});
