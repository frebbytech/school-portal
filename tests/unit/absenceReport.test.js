const { summarizeAbsences } = require("../../common/absenceReport");

describe("absence report", () => {
  const registers = [
    { level: "L1", status: [{ _id: "a", fullName: "Ama", status: "Absent", reasonCode: "sick" }, { _id: "b", fullName: "Kofi", status: "Absent", reason: "old text" }, { _id: "c", fullName: "Esi", status: "Absent" }, { _id: "d", status: "Present" }, { _id: "e", status: "" }] },
    { level: "L2", status: [{ _id: "a", fullName: "Ama", status: "Absent", reasonCode: "sick" }] },
  ];
  const r = summarizeAbsences(registers, { L1: "Class 1A", L2: "Class 2B" });

  it("counts only marked entries, and splits absences with and without a reason", () => {
    expect(r.totals).toEqual({ days: 2, marked: 5, present: 1, absent: 4, withReason: 3, noReason: 1 });
  });
  it("counts by reason, treats an old text-only reason as Other, and always lists every reason", () => {
    const n = (code) => r.byReason.find((x) => x.code === code).count;
    expect([n("sick"), n("other"), n("")]).toEqual([2, 1, 1]);
    expect(r.byReason.length).toBe(11);
  });
  it("ranks classes and students by absences", () => {
    expect(r.byLevel.map((l) => [l.levelName, l.absent])).toEqual([["Class 1A", 3], ["Class 2B", 1]]);
    expect(r.topStudents[0]).toMatchObject({ fullName: "Ama", absent: 2 });
  });
  it("copes with no registers", () => {
    expect(summarizeAbsences([]).totals.absent).toBe(0);
  });
});
