import { actionsFor, buildChoices, countChoices, defaultAction, missingFromOrder, moveItem, summaryText } from "./promotionView";

const cls = (over) => ({ levelId: "c", students: [{ _id: "a" }, { _id: "b", placedIn: "Class 2A" }], promoteTo: { name: "Class 2A" }, repeatTo: { name: "Class 1A" }, graduates: false, ...over });

describe("promotion view helpers", () => {
  it("chooses promote by default, graduate for the final class, nothing when blocked", () => {
    expect(defaultAction(cls())).toBe("promote");
    expect(defaultAction(cls({ graduates: true, promoteTo: null }))).toBe("graduate");
    expect(defaultAction(cls({ promoteTo: null }))).toBeNull();
    expect(actionsFor(cls({ promoteTo: null }))).toEqual(["repeat"]);
  });
  it("sends a choice for each student not yet placed, using the person's change", () => {
    expect(buildChoices([cls()])).toEqual([{ student: "a", action: "promote" }]);
    expect(buildChoices([cls()], { a: "repeat" })).toEqual([{ student: "a", action: "repeat" }]);
    expect(buildChoices([cls({ promoteTo: null, repeatTo: null })])).toEqual([]);
    expect(buildChoices([cls()], { a: "graduate" })).toEqual([]); // not offered for this class
  });
  it("counts, reorders and finds classes missing from the order", () => {
    expect(countChoices([{ action: "promote" }, { action: "promote" }, { action: "repeat" }])).toEqual({ promote: 2, repeat: 1, graduate: 0 });
    expect(moveItem(["a", "b", "c"], 1, -1)).toEqual(["b", "a", "c"]);
    expect(moveItem(["a", "b"], 0, -1)).toEqual(["a", "b"]);
    expect(missingFromOrder(["Class 1"], ["class 1", "Class 2", "Class 2", ""])).toEqual(["Class 2"]);
  });
  it("writes a summary", () => {
    expect(summaryText({ promoted: 3, repeated: 1, graduated: 0, alreadyPlaced: 2 })).toBe("3 promoted, 1 repeating, 2 already placed (left as they were)");
    expect(summaryText({})).toBe("Nothing needed changing");
  });
});
