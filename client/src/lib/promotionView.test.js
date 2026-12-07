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

import { classesWithoutFee, feeNote, money, owingOfChoices } from "./promotionView";

describe("fees before promotion", () => {
  const classes = [
    {
      promoteTo: { name: "Class 2A", fee: null },
      repeatTo: { name: "Class 1A", fee: 120 },
      students: [
        { _id: "a", owing: 60.1 },
        { _id: "b", owing: 0 },
        { _id: "c", owing: 20.2 },
      ],
    },
  ];
  it("writes fees in words", () => {
    expect(money(120)).toBe("GHS 120.00");
    expect(feeNote({ fee: 120 })).toBe("GHS 120.00 a term");
    expect(feeNote({ fee: null })).toBe("no fee set yet");
    expect(feeNote(null)).toBe("");
  });
  it("names the classes students are entering that have no fee", () => {
    const choices = [{ student: "a", action: "promote" }, { student: "b", action: "repeat" }];
    expect(classesWithoutFee(classes, choices)).toEqual(["Class 2A"]);
    expect(classesWithoutFee(classes, [{ student: "b", action: "repeat" }])).toEqual([]);
  });
  it("adds up what moving and leaving students already owe", () => {
    const choices = [{ student: "a", action: "promote" }, { student: "b", action: "repeat" }, { student: "c", action: "graduate" }];
    expect(owingOfChoices(classes, choices)).toEqual({ moving: { total: 60.1, students: 1 }, leaving: { total: 20.2, students: 1 } });
  });
});
