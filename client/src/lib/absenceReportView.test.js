import { share, topReason, periodProblem, classRows, studentRows, fileName } from "./absenceReportView";

describe("absence report helpers", () => {
  it("shares", () => {
    expect(share(1, 4)).toBe("25%");
    expect(share(0, 0)).toBe("—");
  });
  it("names the most common reason, not counting no reason", () => {
    expect(topReason({ sick: 4, travel: 1, "": 9 }, { sick: "Sick" })).toBe("Sick (4)");
    expect(topReason({ "": 3 })).toBe("—");
    expect(topReason(undefined)).toBe("—");
  });
  it("checks the period", () => {
    expect(periodProblem("2026-10-02", "2026-10-01")).not.toBe("");
    expect(periodProblem("2024-01-01", "2026-10-01")).not.toBe("");
    expect(periodProblem("", "2026-10-01")).toBe("");
    expect(periodProblem("2026-09-01", "2026-10-01")).toBe("");
  });
});

describe("absence report downloads", () => {
  const data = {
    totals: { absent: 7 },
    byReason: [{ code: "sick", label: "Sick", count: 5 }, { code: "", label: "No reason given", count: 2 }],
    byLevel: [{ levelName: "Class 1A", absent: 7, byReason: { sick: 5, "": 2 } }],
    topStudents: [{ fullName: "Ama Mensah", levelName: "Class 1A", absent: 4 }],
  };
  it("makes a row per class with a column per reason, and a total row", () => {
    expect(classRows(data)).toEqual([
      ["Class", "Absences", "Sick", "No reason given"],
      ["Class 1A", 7, 5, 2],
      ["All classes", 7, 5, 2],
    ]);
  });
  it("lists the students", () => {
    expect(studentRows(data)).toEqual([["Student", "Class", "Days absent"], ["Ama Mensah", "Class 1A", 4]]);
  });
  it("names the file after what and when", () => {
    expect(fileName("by-class", { from: "2026-09-01T00:00:00Z", to: "2026-12-15T23:59:59Z" })).toBe("absence-by-class-2026-09-01-to-2026-12-15.csv");
    expect(fileName("students", null)).toBe("absence-students.csv");
  });
});
