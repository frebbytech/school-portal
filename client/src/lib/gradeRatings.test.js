import { describe, it, expect } from "vitest";
import { checkImportedRatings, overlapProblem, upsertRating } from "./gradeRatings";
import { gradesValidationSchema } from "@/config/validationSchema";

const A = { grade: "A", lowestMark: 80, highestMark: 100 };
const B = { grade: "B", lowestMark: 70, highestMark: 79 };

describe("overlapProblem", () => {
  it("refuses a range whose lowest mark is above its highest", () => {
    expect(overlapProblem({ lowestMark: 60, highestMark: 50 }, [])).toMatch(/cannot be higher/);
  });
  it("accepts neighbouring ranges (marks are inclusive)", () => {
    expect(overlapProblem({ grade: "C", lowestMark: 60, highestMark: 69 }, [A, B])).toBe("");
  });
  it("refuses a range that shares a mark with another grade, and names it", () => {
    expect(overlapProblem({ grade: "C", lowestMark: 75, highestMark: 85 }, [A, B])).toMatch(/overlaps/);
  });
  it("lets a row replace itself", () => {
    expect(overlapProblem({ grade: "B", lowestMark: 65, highestMark: 79 }, [A, B], "B")).toBe("");
  });
});

describe("upsertRating", () => {
  it("replaces the row with the same grade letter and sorts high to low", () => {
    const out = upsertRating([B, A], { grade: "B", lowestMark: 65, highestMark: 79 });
    expect(out.map((r) => r.grade)).toEqual(["A", "B"]);
    expect(out[1].lowestMark).toBe(65);
  });
  it("keeps two grades that share a remark (they used to be merged)", () => {
    const out = upsertRating([{ ...A, remarks: "Good" }], { ...B, remarks: "Good" });
    expect(out).toHaveLength(2);
  });
});

describe("checkImportedRatings", () => {
  const row = (o) => ({ lowestMark: 0, highestMark: 49, grade: "F", remarks: "Fail", ...o });
  it("accepts good rows", () => {
    const { rows, problems } = checkImportedRatings([row({}), row({ grade: "P", lowestMark: 50, highestMark: 100 })], gradesValidationSchema);
    expect(problems).toEqual([]);
    expect(rows).toHaveLength(2);
  });
  it("reports spreadsheet row numbers for bad rows", () => {
    const { problems } = checkImportedRatings([row({}), row({ grade: "", remarks: "Fail" })], gradesValidationSchema);
    expect(problems[0]).toMatch(/^Row 3:/);
  });
  it("reports overlapping rows", () => {
    const { problems } = checkImportedRatings([row({}), row({ grade: "P", lowestMark: 40, highestMark: 60 })], gradesValidationSchema);
    expect(problems[0]).toMatch(/Row 3: .*overlaps/);
  });
});
