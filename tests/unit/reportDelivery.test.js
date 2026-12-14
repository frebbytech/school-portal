const {
  channelsFor,
  deliverReports,
  summarizeDelivery,
  failureMessage,
  toEntries,
  tallyEntries,
  resendPlan,
} = require("../../common/reportDelivery");

const students = () => [
  { fullName: "Ama", phonenumber: "0240000001", email: "ama@x.com", report_id: "a" },
  { fullName: "Kofi", phonenumber: "", email: "kofi@x.com", report_id: "b" },
  { fullName: "Esi", phonenumber: "0240000003", email: "", report_id: "c" },
  { fullName: "Yaw", phonenumber: "0240000004", email: "yaw@x.com", report_id: "d" },
];

describe("channels", () => {
  it("knows sms, email and both, and nothing else", () => {
    expect(channelsFor("sms")).toEqual(["sms"]);
    expect(channelsFor("email")).toEqual(["email"]);
    expect(channelsFor("both")).toEqual(["sms", "email"]);
    expect(channelsFor("fax")).toBeNull();
  });
});

describe("delivery", () => {
  it("counts sent, failed and skipped per channel, and names who missed out", async () => {
    const send = {
      sms: async (r) => (r.fullName === "Yaw" ? undefined : "ok"),
      mail: async () => "message-id",
    };
    const results = students();
    const outcomes = await deliverReports({ results, type: "both", send, prepare: async () => ["a", "b", "c"] });
    const s = summarizeDelivery(outcomes, { total: 4, type: "both" });
    expect(s.sms).toEqual({ sent: 2, failed: 1, skipped: 1 });
    // Yaw's PDF was not made (failed); Esi has no email (skipped)
    expect(s.email).toEqual({ sent: 2, failed: 1, skipped: 1 });
    expect(s.failedNames).toEqual(["Yaw"]);
    expect(s.skippedNames.sort()).toEqual(["Esi", "Kofi"]);
    expect(s.delivered).toBe(true);
    expect(s.allFailed).toBe(false);
    expect(s.message).toContain("SMS: 2 sent, 1 failed, 1 without a phone number");
  });

  it("does not send to people without a phone or email", async () => {
    const sms = jest.fn().mockResolvedValue("ok");
    await deliverReports({ results: students(), type: "sms", send: { sms }, prepare: async () => [] });
    expect(sms).toHaveBeenCalledTimes(3);
  });

  it("treats a thrown error as one failed message, not a failed batch", async () => {
    const send = { sms: async (r) => { if (r.fullName === "Ama") throw new Error("boom"); return "ok"; } };
    const outcomes = await deliverReports({ results: students(), type: "sms", send, prepare: async () => [] });
    const s = summarizeDelivery(outcomes, { total: 4, type: "sms" });
    expect(s.sms).toEqual({ sent: 2, failed: 1, skipped: 1 });
  });

  it("reports an outage: everything tried failed", async () => {
    const outcomes = await deliverReports({ results: students(), type: "sms", send: { sms: async () => undefined }, prepare: async () => [] });
    const s = summarizeDelivery(outcomes, { total: 4, type: "sms" });
    expect(s.allFailed).toBe(true);
    expect(failureMessage(s, "sms")).toMatch(/None of the reports could be sent/);
  });

  it("reports when nobody has a contact detail", async () => {
    const results = [{ fullName: "Ama", report_id: "a" }, { fullName: "Kofi", report_id: "b" }];
    const outcomes = await deliverReports({ results, type: "email", send: { mail: jest.fn() }, prepare: async () => ["a", "b"] });
    const s = summarizeDelivery(outcomes, { total: 2, type: "email" });
    expect(s.nobodyReachable).toBe(true);
    expect(failureMessage(s, "email")).toBe("None of the 2 students has an email address on record, so nothing was sent.");
  });

  it("says it in the singular for one student", async () => {
    const outcomes = await deliverReports({ results: [{ fullName: "Ama" }], type: "sms", send: { sms: jest.fn() }, prepare: async () => [] });
    const s = summarizeDelivery(outcomes, { total: 1, type: "sms" });
    expect(failureMessage(s, "sms")).toBe("This student has no phone number on record, so nothing was sent.");
  });

  it("counts every report as failed when the PDFs cannot be prepared", async () => {
    const mail = jest.fn().mockResolvedValue("id");
    const outcomes = await deliverReports({
      results: students(), type: "email", send: { mail }, prepare: async () => { throw new Error("no browser"); },
    });
    expect(mail).not.toHaveBeenCalled();
    expect(summarizeDelivery(outcomes, { total: 4, type: "email" }).allFailed).toBe(true);
  });
});

describe("the per-student record", () => {
  const people = () => [
    { _id: "1", fullName: "Ama", indexnumber: "A1", phonenumber: "0240000001", email: "ama@x.com", report_id: "a" },
    { _id: "2", fullName: "Kofi", indexnumber: "K2", phonenumber: "0240000002", email: "", report_id: "b" },
    { _id: "3", fullName: "Esi", indexnumber: "E3", phonenumber: "0240000003", email: "esi@x.com", report_id: "c" },
  ];
  const send = {
    sms: async (r) => (r._id === "3" ? { status: "error" } : { status: "success", data: [{ id: `m-${r._id}` }] }),
    mail: async () => "queued",
  };
  const run = async (extra = {}) =>
    deliverReports({ results: people(), type: "both", send, prepare: async (rs) => rs.map((r) => r.report_id), ...extra });

  it("keeps the SMS provider's id for each accepted text", async () => {
    const entries = toEntries(await run());
    const sms = Object.fromEntries(entries.filter((e) => e.channel === "sms").map((e) => [e.name, e]));
    expect(sms.Ama).toMatchObject({ status: "accepted", providerId: "m-1", examination: "1" });
    expect(sms.Kofi).toMatchObject({ status: "accepted", providerId: "m-2" });
    expect(sms.Esi.status).toBe("failed");
    expect(sms.Esi.providerId).toBeUndefined();
  });

  it("counts a provider answer of status: error as a failure, not a send", async () => {
    const s = summarizeDelivery(await run(), { total: 3, type: "both" });
    expect(s.sms).toEqual({ sent: 2, failed: 1, skipped: 0 });
  });

  it("marks people without an email as skipped, and email as accepted only", async () => {
    const entries = toEntries(await run());
    const email = Object.fromEntries(entries.filter((e) => e.channel === "email").map((e) => [e.name, e.status]));
    expect(email).toEqual({ Ama: "accepted", Kofi: "skipped", Esi: "accepted" });
    expect(entries.filter((e) => e.channel === "email").every((e) => e.providerId === undefined)).toBe(true);
  });

  it("tallies per channel, separating texts that can still be checked from those that cannot", () => {
    const t = tallyEntries([
      { channel: "sms", status: "accepted", providerId: "x" },
      { channel: "sms", status: "accepted" },
      { channel: "sms", status: "delivered", providerId: "y" },
      { channel: "sms", status: "failed" },
      { channel: "email", status: "accepted" },
      { channel: "email", status: "skipped" },
    ]);
    expect(t.sms).toMatchObject({ accepted: 2, delivered: 1, failed: 1, waiting: 1, untracked: 1 });
    expect(t.email).toMatchObject({ accepted: 1, skipped: 1, waiting: 0 });
    expect(tallyEntries()).toEqual({});
  });

  it("plans a resend from failures only: skipped and accepted are left alone", () => {
    const plan = resendPlan([
      { examination: "1", channel: "sms", status: "failed" },
      { examination: "1", channel: "email", status: "failed" },
      { examination: "2", channel: "sms", status: "skipped" },
      { examination: "3", channel: "sms", status: "accepted" },
      { examination: "4", channel: "email", status: "failed" },
    ]);
    expect(plan.only).toEqual([
      { examination: "1", channels: ["sms", "email"] },
      { examination: "4", channels: ["email"] },
    ]);
    expect(plan.type).toBe("both");
    expect(resendPlan([{ examination: "1", channel: "sms", status: "failed" }]).type).toBe("sms");
    expect(resendPlan([{ examination: "1", channel: "email", status: "failed" }]).type).toBe("email");
    expect(resendPlan([{ examination: "1", channel: "sms", status: "accepted" }])).toEqual({ only: [], type: null });
  });

  it("sends only the wanted student and channel pairs", async () => {
    const sms = jest.fn().mockResolvedValue({ data: [{ id: "z" }] });
    const mail = jest.fn().mockResolvedValue("ok");
    const wanted = new Map([["3", new Set(["sms"])], ["1", new Set(["email"])]]);
    const outcomes = await deliverReports({
      results: people(), type: "both", send: { sms, mail }, prepare: async (rs) => rs.map((r) => r.report_id), wanted,
    });
    expect(sms).toHaveBeenCalledTimes(1);
    expect(sms.mock.calls[0][0].fullName).toBe("Esi");
    expect(mail).toHaveBeenCalledTimes(1);
    expect(mail.mock.calls[0][0].fullName).toBe("Ama");
    expect(outcomes).toHaveLength(2);
  });

  it("makes PDFs only for the wanted email recipients", async () => {
    const prepare = jest.fn().mockResolvedValue(["a"]);
    const wanted = new Map([["1", new Set(["email"])]]);
    await deliverReports({ results: people(), type: "email", send: { mail: async () => "ok" }, prepare, wanted });
    expect(prepare.mock.calls[0][0].map((r) => r.fullName)).toEqual(["Ama"]);
  });
});
