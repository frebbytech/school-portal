const { providerIdsFrom, parseReports, parseLookup, normalizeStatus, tally } = require("../../common/deliveryReports");

describe("deliveryReports", () => {
  it("finds the message ids in a provider's answer, whatever the shape", () => {
    expect(providerIdsFrom({ status: "success", data: [{ recipient: "024", id: "a1" }, { recipient: "025", id: "a2" }] })).toEqual(["a1", "a2"]);
    expect(providerIdsFrom({ message_id: "x9" })).toEqual(["x9"]);
    expect(providerIdsFrom({ data: { messageId: 77 } })).toEqual(["77"]);
    expect(providerIdsFrom([{ id: "a" }, { id: "a" }])).toEqual(["a"]);
    expect(providerIdsFrom(true)).toEqual([]);
    expect(providerIdsFrom(undefined)).toEqual([]);
    expect(providerIdsFrom({ status: "error", message: "no credit" })).toEqual([]);
  });

  it("maps provider words to delivered, failed or pending", () => {
    for (const w of ["DELIVERED", "Delivrd", "success"]) expect(normalizeStatus(w)).toBe("delivered");
    for (const w of ["failed", "UNDELIVERED", "Rejected", "expired"]) expect(normalizeStatus(w)).toBe("failed");
    for (const w of ["queued", "sent", "submitted", "", undefined]) expect(normalizeStatus(w)).toBe("pending");
  });

  it("reads one report, a list, or a nested list; skips entries with no status or id", () => {
    expect(parseReports({ id: "a1", status: "DELIVRD" })).toEqual([{ providerId: "a1", status: "delivered" }]);
    expect(parseReports([{ message_id: "a2", status: "Failed" }, { id: "a3" }, { status: "delivered" }])).toEqual([{ providerId: "a2", status: "failed" }]);
    expect(parseReports({ data: { reports: [{ id: "z", delivery_status: "pending" }] } })).toEqual([{ providerId: "z", status: "pending" }]);
    expect(parseReports("nonsense")).toEqual([]);
  });

  it("tallies what is known", () => {
    expect(tally([{ status: "delivered" }, { status: "accepted" }, { status: "failed" }, { status: "delivered" }])).toEqual({ tracked: 4, delivered: 2, failed: 1, pending: 1 });
    expect(tally(undefined)).toEqual({ tracked: 0, delivered: 0, failed: 0, pending: 0 });
  });
});

describe("Arkesel status words and look-up answers", () => {
  it("reads Arkesel's statuses: NOT_DELIVERED, PROHIBITED and EXPIRED are failures, SUBMITTED and QUEUED are still waiting", () => {
    expect(["DELIVERED", "NOT_DELIVERED", "PROHIBITED", "EXPIRED", "SUBMITTED", "QUEUED"].map(normalizeStatus)).toEqual([
      "delivered", "failed", "failed", "failed", "pending", "pending",
    ]);
  });

  it("reads the batch report, where the message id is the KEY of each entry", () => {
    const answer = {
      status: "success",
      data: { "id-1": { status: "DELIVERED", recipient: "233" }, "id-2": { status: "NOT_DELIVERED" }, "id-3": { recipient: "233" } },
    };
    expect(parseLookup(answer)).toEqual([
      { providerId: "id-1", status: "delivered" },
      { providerId: "id-2", status: "failed" },
    ]);
  });

  it("reads Arkesel's real answer, where each entry's status is message_status", () => {
    const answer = {
      status: "success",
      data: {
        "3d121553-5e82-46c9-bf09-052c9cd733ea": {
          senderID: "NEC", receiver: "XXXXXXXXXX", message_status: "DELIVERED",
          message: "Dear parent, your results are ...", message_count: 3, sent_at_time: "2026-12-15T23:32:39.000000Z",
        },
        "id-2": { message_status: "NOT_DELIVERED" },
        "id-3": { message_status: "SUBMITTED" },
        "id-4": { message_status: "PROHIBITED" },
        "id-5": { receiver: "XXXXXXXXXX" },
      },
    };
    expect(parseLookup(answer)).toEqual([
      { providerId: "3d121553-5e82-46c9-bf09-052c9cd733ea", status: "delivered" },
      { providerId: "id-2", status: "failed" },
      { providerId: "id-3", status: "pending" },
      { providerId: "id-4", status: "failed" },
    ]);
  });

  it("copes with anything else the provider might answer", () => {
    for (const odd of [undefined, null, "oops", { data: [] }, { data: "x" }, { status: "error" }]) {
      expect(parseLookup(odd)).toEqual([]);
    }
  });

  it("finds ids in a send answer written as id or ID", () => {
    expect(providerIdsFrom({ status: "success", data: [{ id: "u1" }, { ID: "u2" }] })).toEqual(["u1", "u2"]);
  });
});

