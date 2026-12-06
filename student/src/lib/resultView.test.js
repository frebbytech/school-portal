import { scoreLimits, percentText, subjectText, barValue } from "./resultView";

describe("resultView", () => {
  it("reads the term's split, defaulting to 50/50 when it is missing or bad", () => {
    expect(scoreLimits({ class: "40", exams: "60" })).toEqual({ classMax: 40, examsMax: 60 });
    expect(scoreLimits(undefined)).toEqual({ classMax: 50, examsMax: 50 });
    expect(scoreLimits({ class: "x", exams: "0" })).toEqual({ classMax: 50, examsMax: 50 });
  });
  it("shows a dash instead of NaN or undefined", () => {
    expect(percentText(72)).toBe("72%");
    expect(percentText(0)).toBe("0%");
    expect(percentText(null)).toBe("—");
    expect(percentText(NaN)).toBe("—");
    expect(subjectText({ subject: "Maths", totalScore: 86 })).toBe("Maths (86)");
    expect(subjectText(undefined)).toBe("—");
  });
  it("keeps a bar between 0 and 100", () => {
    expect([barValue(NaN), barValue(-5), barValue(140), barValue(60)]).toEqual([0, 0, 100, 60]);
  });
});
