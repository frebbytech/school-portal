import { describe, it, expect } from "vitest";
import { deliveryLines, hasWaitingReports, statusLabel } from "./deliveryView";

describe("statusLabel", () => {
  it("says accepted, never 'delivered'", () => {
    expect(statusLabel({ active: true })).toBe("Accepted for delivery");
    expect(statusLabel({ active: false })).toBe("Not sent");
    expect(statusLabel(undefined)).toBe("Not sent");
  });
});

describe("deliveryLines", () => {
  it("is empty for a message sent before this was kept", () => {
    expect(deliveryLines({ active: true })).toEqual([]);
  });

  it("shows delivered, failed and still-waiting counts for SMS", () => {
    const lines = deliveryLines({ sent: { sms: 12 }, tally: { tracked: 12, delivered: 9, failed: 1 } });
    expect(lines).toEqual(["SMS: accepted for 12 phone numbers; 9 delivered, 1 failed, 2 awaiting a report."]);
  });

  it("leaves out zero failures and zero waiting", () => {
    expect(deliveryLines({ sent: { sms: 1 }, tally: { tracked: 1, delivered: 1, failed: 0 } })).toEqual([
      "SMS: accepted for 1 phone number; 1 delivered.",
    ]);
  });

  it("says plainly when the provider sends no reports", () => {
    expect(deliveryLines({ sent: { sms: 3 }, tally: { tracked: 0, delivered: 0, failed: 0 } })[0]).toMatch(/No delivery report is available/);
    expect(deliveryLines({ sent: { sms: 3 } })[0]).toMatch(/No delivery report is available/);
  });

  it("says email cannot be confirmed", () => {
    expect(deliveryLines({ sent: { email: 2 } })).toEqual([
      "Email: accepted by the mail server for 2 addresses. Whether it reached an inbox cannot be confirmed.",
    ]);
  });
});

describe("hasWaitingReports", () => {
  it("is true only while some tracked SMS have no final state", () => {
    expect(hasWaitingReports({ sent: { sms: 3 }, tally: { tracked: 3, delivered: 1, failed: 0 } })).toBe(true);
    expect(hasWaitingReports({ sent: { sms: 3 }, tally: { tracked: 3, delivered: 2, failed: 1 } })).toBe(false);
    expect(hasWaitingReports({ sent: { sms: 3 }, tally: { tracked: 0, delivered: 0, failed: 0 } })).toBe(false);
    expect(hasWaitingReports({ sent: { email: 2 } })).toBe(false);
    expect(hasWaitingReports(undefined)).toBe(false);
  });
});
