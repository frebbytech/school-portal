const { feeByLevel, owingByStudent, owingTotals } = require("../../common/promotionFees");

describe("promotion fees", () => {
  const fees = feeByLevel(["l1", "l2", "l3"], [
    { level: "l1", amount: [{ amount: 100 }, { amount: 50.5 }] },
    { level: "l2", amount: [] },
    { level: "other", amount: [{ amount: 9 }] },
  ]);

  it("totals a class's fee items, and says null (not zero) when none is set", () => {
    expect(fees.get("l1")).toBe(150.5);
    expect(fees.get("l2")).toBeNull();
    expect(fees.get("l3")).toBeNull();
    expect(fees.has("other")).toBe(false);
  });

  it("adds up what each student still owes across records, without rounding noise", () => {
    const owing = owingByStudent(
      [
        { student: "s1", level: "l1", payment: [{ paid: 100 }] },
        { student: "s1", level: "l1", payment: [{ paid: 0.1 }, { paid: 0.2 }] },
        { student: "s2", level: "l1", payment: [{ paid: 500 }] }, // over-paid: owes nothing, cancels nothing
        { student: "s3", level: "l3", payment: [] }, // no fee set: nothing known to owe
      ],
      fees
    );
    expect(owing.get("s1")).toBe(50.5 + 150.2);
    expect(owing.get("s2")).toBe(0);
    expect(owing.get("s3")).toBe(0);
    expect(owingTotals(["s1", "s2", "s3", "nobody"], owing)).toEqual({ total: 200.7, students: 1 });
  });

  it("counts a term the student was in a class for even with no fee record, but not terms before they joined", () => {
    const feeOf = new Map([["old", 300], ["new", 500]]);
    const memberships = [
      { student: "never", level: "old", term: "t1" }, // was in the class, nothing paid, no record
      { student: "never", level: "new", term: "t2" }, // the new term: left out
      { student: "joined", level: "new", term: "t2" }, // joined in the new term only
    ];
    const owing = owingByStudent([], feeOf, memberships, "t2");
    expect(owing.get("never")).toBe(300);
    expect(owing.has("joined") ? owing.get("joined") : 0).toBe(0);
  });

  it("uses the record's payments when there is one, and charges a term once", () => {
    const feeOf = new Map([["old", 300]]);
    const records = [{ student: "s", level: "old", term: "t1", payment: [{ paid: 100 }] }];
    const memberships = [
      { student: "s", level: "old", term: "t1" },
      { student: "s", level: "other", term: "t1" }, // wrongly listed in two classes: charged once
    ];
    expect(owingByStudent(records, feeOf, memberships, "t2").get("s")).toBe(200);
  });
});
