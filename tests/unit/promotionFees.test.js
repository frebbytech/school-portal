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
});
