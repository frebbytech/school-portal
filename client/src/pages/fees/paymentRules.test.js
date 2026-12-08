import { describe, it, expect } from "vitest";
import { checkAmount, exceedsOutstanding, overpaymentMessage, paymentBlocker, receiptFigures } from "./paymentRules";

describe("checkAmount", () => {
  it("accepts whole and 2-decimal amounts", () => {
    expect(checkAmount("150")).toEqual({ ok: true, amount: 150 });
    expect(checkAmount(" 150.5 ")).toEqual({ ok: true, amount: 150.5 });
    expect(checkAmount(0.25)).toEqual({ ok: true, amount: 0.25 });
  });
  it("explains each refusal", () => {
    expect(checkAmount("").message).toMatch(/Enter the amount/);
    expect(checkAmount(undefined).ok).toBe(false);
    expect(checkAmount("abc").message).toMatch(/must be a number/);
    expect(checkAmount("-5").ok).toBe(false);
    expect(checkAmount("1e3").ok).toBe(false);
    expect(checkAmount("10.123").message).toMatch(/2 decimal/);
    expect(checkAmount("0").message).toMatch(/more than zero/);
    expect(checkAmount("0.00").ok).toBe(false);
  });
});

describe("overpayment and balance", () => {
  it("compares in pesewas", () => {
    expect(exceedsOutstanding(0.3, 0.1 + 0.2)).toBe(false);
    expect(exceedsOutstanding(100.01, 100)).toBe(true);
    expect(exceedsOutstanding(100, 100)).toBe(false);
    expect(exceedsOutstanding(5, undefined)).toBe(true);
  });
});

describe("paymentBlocker", () => {
  const ok = { current: { _id: "c1" }, totalOutstanding: 300 };
  it("blocks until a student is chosen, loaded and has a record", () => {
    expect(paymentBlocker({ studentId: "", fees: ok })).toMatch(/Choose a student/);
    expect(paymentBlocker({ studentId: "s", fees: undefined, loading: true })).toMatch(/Loading/);
    expect(paymentBlocker({ studentId: "s", fees: undefined, failed: true })).toMatch(/could not be loaded/);
    expect(paymentBlocker({ studentId: "s", fees: { current: {}, totalOutstanding: 5 } })).toMatch(/no fee record/);
    expect(paymentBlocker({ studentId: "s", fees: { ...ok, totalOutstanding: 0 } })).toMatch(/fully paid/);
  });
  it("allows a payment when everything is in place", () => {
    expect(paymentBlocker({ studentId: "s", fees: ok })).toBe("");
  });
});

describe("receiptFigures", () => {
  it("shows the server's figures as they are and adds nothing up in the browser", () => {
    const r = receiptFigures({ paid: 0.2, feePaid: 0.1, paidThisTerm: 0.3, outstanding: 50, fee: 400, arreas: 10 });
    expect(r).toEqual({ paidNow: 0.2, totalPaid: 0.3, termOnly: false, outstanding: 50, termFee: 400, arrears: 10, appliedTo: [] });
  });
  it("marks an older receipt whose balance covers only its own term", () => {
    expect(receiptFigures({ paid: 30, paidThisTerm: 30, outstanding: 70, balanceScope: "term" }).termOnly).toBe(true);
  });
  it("never shows NaN when a figure is missing", () => {
    expect(receiptFigures({ paid: 100 })).toEqual({ paidNow: 100, totalPaid: 100, termOnly: false, outstanding: 0, termFee: 0, arrears: 0, appliedTo: [] });
    expect(receiptFigures()).toMatchObject({ paidNow: 0, totalPaid: 0 });
  });
});

describe("overpaymentMessage", () => {
  it("names the amount owed, and says when nothing is owed", () => {
    expect(overpaymentMessage(150)).toBe("This is more than the GHS 150.00 still owed. Advance payments are not accepted.");
    expect(overpaymentMessage(0)).toMatch(/Nothing is owed/);
  });
});

describe("receiptFigures for a payment split over terms", () => {
  it("uses what the server says was paid for this term, and lists where the money went", () => {
    const r = receiptFigures({ paid: 120, feePaid: 0, paidThisTerm: 70, appliedTo: [{ term: "Term 1", amount: 50 }, { term: "Term 2", amount: 70 }], outstanding: 30, fee: 100, arreas: 50 });
    expect(r.paidNow).toBe(120);
    expect(r.totalPaid).toBe(70);
    expect(r.appliedTo).toHaveLength(2);
  });
});
