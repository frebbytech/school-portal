import { reasonText, reasonProblem } from "./absenceReasons";

describe("absence reasons", () => {
  it("writes a reason the same way every time", () => {
    expect(reasonText({ reasonCode: "travel" })).toBe("Travel");
    expect(reasonText({ reasonCode: "sick", reason: " Malaria " })).toBe("Sick: Malaria");
    expect(reasonText({ reasonCode: "other", reason: "Funeral" })).toBe("Funeral");
    expect(reasonText({ reason: "Old text" })).toBe("Old text");
    expect(reasonText({})).toBe("");
  });
  it("requires an explanation for Other only", () => {
    expect(reasonProblem({ reasonCode: "other", reason: "  " })).not.toBe("");
    expect(reasonProblem({ reasonCode: "other", reason: "Funeral" })).toBe("");
    expect(reasonProblem({ reasonCode: "sick", reason: "" })).toBe("");
  });
});
