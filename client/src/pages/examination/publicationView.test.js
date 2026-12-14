import { describe, expect, it } from "vitest";
import { entryStatus, hasWaiting, tallyLines, visibleEntries } from "./publicationView";

describe("tallyLines", () => {
  it("says what is known per channel, without claiming email was delivered", () => {
    const lines = tallyLines({
      sms: { delivered: 9, failed: 1, waiting: 2, untracked: 0, skipped: 3, accepted: 2 },
      email: { accepted: 5, failed: 1, skipped: 2 },
    });
    expect(lines[0]).toBe("SMS: 9 delivered, 1 failed, 2 waiting for a report, 3 without a phone number");
    expect(lines[1]).toBe("Email: 5 accepted by the mail server (delivery cannot be confirmed), 1 failed, 2 without an email address");
  });

  it("mentions texts that cannot be checked", () => {
    expect(tallyLines({ sms: { untracked: 1 } })[0]).toBe("SMS: 1 text accepted (no report available)");
    expect(tallyLines({ sms: { untracked: 4 } })[0]).toContain("4 texts");
  });

  it("handles nothing at all", () => {
    expect(tallyLines(undefined)).toEqual([]);
    expect(tallyLines({ sms: {} })).toEqual(["SMS: nothing sent"]);
  });
});

describe("visibleEntries", () => {
  const entries = [
    { name: "Zed", channel: "sms", status: "delivered" },
    { name: "Yaw", channel: "sms", status: "accepted", waiting: true },
    { name: "Esi", channel: "sms", status: "skipped" },
    { name: "Kofi", channel: "sms", status: "failed" },
    { name: "Ama", channel: "email", status: "accepted" },
  ];

  it("lists only those who need attention, failures first", () => {
    expect(visibleEntries(entries).map((e) => e.name)).toEqual(["Kofi", "Esi", "Yaw"]);
  });

  it("lists everyone on request, still failures first", () => {
    expect(visibleEntries(entries, true).map((e) => e.name)).toEqual(["Kofi", "Esi", "Yaw", "Ama", "Zed"]);
  });

  it("does not change the list it is given", () => {
    const copy = JSON.stringify(entries);
    visibleEntries(entries, true);
    expect(JSON.stringify(entries)).toBe(copy);
  });
});

describe("entryStatus and hasWaiting", () => {
  it("words each status honestly", () => {
    expect(entryStatus({ channel: "sms", status: "accepted", waiting: true })).toBe("Accepted, waiting for a report");
    expect(entryStatus({ channel: "email", status: "accepted" })).toBe("Accepted by the mail server");
    expect(entryStatus({ channel: "sms", status: "failed" })).toBe("Failed");
    expect(entryStatus({ channel: "sms", status: "delivered" })).toBe("Delivered");
    expect(entryStatus({ channel: "sms", status: "skipped" })).toBe("No phone / email on record");
  });

  it("knows when a check could change something", () => {
    expect(hasWaiting({ tally: { sms: { waiting: 2 } } })).toBe(true);
    expect(hasWaiting({ tally: { sms: { waiting: 0 } } })).toBe(false);
    expect(hasWaiting(undefined)).toBe(false);
  });
});
