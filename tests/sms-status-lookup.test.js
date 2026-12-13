jest.mock("../config/sms/messenger", () => ({ sendSMS: jest.fn().mockResolvedValue(true) }));
jest.mock("../config/mail/mailer", () => jest.fn().mockResolvedValue(true));
jest.mock("../config/sms/status", () => ({ fetchSmsStatuses: jest.fn(), reportUrl: jest.fn() }));

const request = require("supertest");
const mongoose = require("mongoose");

const app = require("../app");
const Message = require("../models/messageModel");
const { fetchSmsStatuses } = require("../config/sms/status");
const { createSchool, createUser, staffToken } = require("./helpers");

const base = "/api/frebbys/v1";
const as = (req, token) => req.set("Authorization", `Bearer ${token}`);

describe("asking the SMS provider what happened to a message", () => {
  let school, other, adminTok, otherTok;
  beforeAll(async () => {
    school = await createSchool();
    other = await createSchool();
    adminTok = staffToken(await createUser(school, "administrator"));
    otherTok = staffToken(await createUser(other, "administrator"));
  });
  beforeEach(() => fetchSmsStatuses.mockReset());

  const makeMessage = (ids, sch = school) =>
    Message.create({
      school: sch._id,
      type: "sms",
      body: { title: "t", message: "m" },
      active: true,
      sent: { sms: ids.length },
      deliveries: ids.map((providerId) => ({ providerId, status: "accepted" })),
      tally: { tracked: ids.length, delivered: 0, failed: 0 },
    });
  const refresh = (id, tok = adminTok) => as(request(app).post(`${base}/messages/${id}/refresh-delivery`), tok);

  it("moves accepted messages to delivered or failed, and leaves unfinished ones waiting", async () => {
    const m = await makeMessage(["a1", "a2", "a3"]);
    fetchSmsStatuses.mockResolvedValue({
      ok: true,
      reports: [
        { providerId: "a1", status: "delivered" },
        { providerId: "a2", status: "failed" },
        { providerId: "a3", status: "pending" },
      ],
    });
    const res = await refresh(m._id);
    expect(res.status).toBe(200);
    expect(res.body.checked).toBe(3);
    expect(res.body.updated).toBe(2);
    expect(res.body.tally).toEqual({ tracked: 3, delivered: 1, failed: 1 });
    const after = await Message.findById(m._id).select("+deliveries");
    expect(after.deliveries.map((d) => d.status)).toEqual(["delivered", "failed", "accepted"]);
  });

  it("asks only about the ones still waiting, and a repeat cannot count twice", async () => {
    const m = await makeMessage(["b1", "b2"]);
    fetchSmsStatuses.mockResolvedValueOnce({ ok: true, reports: [{ providerId: "b1", status: "delivered" }] });
    await refresh(m._id);
    fetchSmsStatuses.mockResolvedValueOnce({ ok: true, reports: [{ providerId: "b1", status: "failed" }] });
    const again = await refresh(m._id);
    expect(fetchSmsStatuses).toHaveBeenLastCalledWith(["b2"]);
    expect(again.body.updated).toBe(0);
    expect((await Message.findById(m._id)).tally).toEqual({ tracked: 2, delivered: 1, failed: 0 });
  });

  it("does not call the provider when nothing is waiting", async () => {
    const m = await makeMessage(["c1"]);
    await Message.updateOne({ _id: m._id }, { $set: { "deliveries.0.status": "delivered" } });
    const res = await refresh(m._id);
    expect(res.status).toBe(200);
    expect(res.body.checked).toBe(0);
    expect(fetchSmsStatuses).not.toHaveBeenCalled();
  });

  it("answers 502 and changes nothing when the provider cannot be reached", async () => {
    const m = await makeMessage(["d1"]);
    fetchSmsStatuses.mockResolvedValue({ ok: false });
    const res = await refresh(m._id);
    expect(res.status).toBe(502);
    expect((await Message.findById(m._id)).tally).toEqual({ tracked: 1, delivered: 0, failed: 0 });
  });

  it("only works on this school's messages, and needs a signed-in staff member", async () => {
    const m = await makeMessage(["e1"]);
    expect((await refresh(m._id, otherTok)).status).toBe(404);
    expect((await refresh(new mongoose.Types.ObjectId())).status).toBe(404);
    expect((await refresh("not-an-id")).status).toBe(404);
    expect((await request(app).post(`${base}/messages/${m._id}/refresh-delivery`)).status).toBe(401);
    expect(fetchSmsStatuses).not.toHaveBeenCalled();
  });

  it("ignores a provider answer for ids that belong to another school's message", async () => {
    const mine = await makeMessage(["f1"]);
    const theirs = await makeMessage(["f2"], other);
    fetchSmsStatuses.mockResolvedValue({ ok: true, reports: [{ providerId: "f2", status: "delivered" }] });
    const res = await refresh(mine._id);
    expect(res.body.updated).toBe(0);
    expect((await Message.findById(theirs._id)).tally.delivered).toBe(0);
  });
});
