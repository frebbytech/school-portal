import { share, topReason, periodProblem } from "./absenceReportView";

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
