const request = require("supertest");
const mongoose = require("mongoose");

jest.mock("../config/sms/messenger", () => ({ sendSMS: jest.fn(), sendReportSMS: jest.fn() }));
jest.mock("../config/mail/mail2", () => ({ sendReportMail: jest.fn() }));
jest.mock("../config/generateReportTemplate", () => jest.fn().mockResolvedValue("<html></html>"));
jest.mock("../config/generateReport", () => jest.fn().mockResolvedValue("file.pdf"));
jest.mock("../config/sms/status", () => ({ fetchSmsStatuses: jest.fn(), reportUrl: jest.fn() }));

const { sendReportSMS } = require("../config/sms/messenger");
const { fetchSmsStatuses } = require("../config/sms/status");
const app = require("../app");
const { getQueue, closeQueue } = require("../jobs/queue");
const Session = require("../models/sessionModel");
const Term = require("../models/termModel");
const Level = require("../models/levelModel");
const Student = require("../models/studentModel");
const Subject = require("../models/subjectModel");
const Examination = require("../models/examinationModel");
const ReportPublication = require("../models/reportPublicationModel");
const { createSchool, createUser, staffToken } = require("./helpers");

const base = "/api/frebbys/v1/examinations";
const oid = () => new mongoose.Types.ObjectId();
const make = (Model, data) => new Model(data).save({ validateBeforeSave: false });
const uniq = (p) => `${p}${oid().toString().slice(-10)}`;
const as = (req, token) => req.set("Authorization", `Bearer ${token}`);

// What a report card publication records about each student, so the screen can say who got
// what, ask the SMS provider later, and resend to only the ones that failed.
describe("report card delivery tracking", () => {
  let school, other, tok, otherTok, session, term, level, ama, kofi;
  const savedLimit = process.env.PUBLISH_MAX_STUDENTS;

  beforeAll(async () => {
    process.env.PUBLISH_MAX_STUDENTS = "0"; // reach both students, not just the first
    school = await createSchool();
    other = await createSchool();
    tok = staffToken(await createUser(school, "administrator"));
    otherTok = staffToken(await createUser(other, "administrator"));
    session = await make(Session, { school: school._id });
    term = await make(Term, { school: school._id, session: session._id, active: true, status: "current" });
    const maths = await make(Subject, { school: school._id, name: "Maths", subject: "Maths" });
    const student = (firstname, phonenumber) =>
      make(Student, { indexnumber: uniq("t"), school: school._id, firstname, surname: "T", gender: "female", phonenumber });
    ama = await student("Ama", "0240000001");
    kofi = await student("Kofi", "0240000002");
    level = await make(Level, { school: school._id, session: session._id, term: term._id, subjects: [maths._id], students: [ama._id, kofi._id] });
    for (const s of [ama, kofi]) {
      await make(Examination, {
        session: session._id, term: term._id, level: level._id, student: s._id, school: school._id, createdBy: oid(),
        scores: [{ _id: maths._id, subject: "Maths", classScore: 20, examsScore: 40, totalScore: 60 }], overallScore: 60,
      });
    }
  });

  afterAll(async () => {
    if (savedLimit === undefined) delete process.env.PUBLISH_MAX_STUDENTS;
    else process.env.PUBLISH_MAX_STUDENTS = savedLimit;
    await closeQueue();
  });

  beforeEach(async () => {
    sendReportSMS.mockReset();
    fetchSmsStatuses.mockReset();
    await ReportPublication.deleteMany({ school: school._id });
  });

  // Ama's text is accepted (id a-1), Kofi's is refused outright
  const publishWithOneRefused = async () => {
    sendReportSMS.mockImplementation(async (r) => (/kofi/i.test(r.fullName) ? { status: "error" } : { status: "success", data: [{ id: "a-1" }] }));
    const res = await as(request(app).post(`${base}/publish`), tok).send({
      sessionId: String(session._id), termId: String(term._id), levelId: String(level._id), type: "sms",
    });
    expect(res.status).toBe(202);
    await getQueue().drain();
    return res.body.publicationId;
  };
  const url = (id) => `${base}/publications/${id}?levelId=${level._id}`;
  const get = (id, token = tok) => as(request(app).get(url(id)), token);
  const post = (id, tail, token = tok) => as(request(app).post(`${base}/publications/${id}${tail}`), token).send({ levelId: String(level._id) });

  it("records each student's outcome and the provider's message id", async () => {
    const id = await publishWithOneRefused();
    const res = await get(id);
    expect(res.status).toBe(200);
    expect(res.body.tracked).toBe(true);
    // a full name is upper case with the surname first ("T AMA"), so match the first name anywhere in it
    const byName = Object.fromEntries(["Ama", "Kofi"].map((first) => [first, res.body.entries.find((e) => e.name.toUpperCase().includes(first.toUpperCase()))]));
    expect(byName.Ama).toMatchObject({ channel: "sms", status: "accepted", waiting: true });
    expect(byName.Kofi).toMatchObject({ channel: "sms", status: "failed", waiting: false });
    expect(res.body.tally.sms).toMatchObject({ accepted: 1, failed: 1, waiting: 1 });
    expect(res.body.canResend).toBe(true);
    // no phone numbers or provider ids leave the server
    expect(JSON.stringify(res.body)).not.toMatch(/0240000001|a-1/);
  });

  it("does not load the per-student record when only listing publications", async () => {
    await publishWithOneRefused();
    const res = await as(request(app).get(`${base}/publications?levelId=${level._id}&termId=${term._id}`), tok);
    expect(res.status).toBe(200);
    expect(res.body[0].deliveries).toBeUndefined();
  });

  it("asks the provider and moves accepted texts to delivered or failed", async () => {
    const id = await publishWithOneRefused();
    fetchSmsStatuses.mockResolvedValue({ ok: true, reports: [{ providerId: "a-1", status: "delivered" }] });
    const res = await post(id, "/refresh-delivery");
    expect(res.status).toBe(200);
    expect(fetchSmsStatuses).toHaveBeenCalledWith(["a-1"]);
    expect(res.body.updated).toBe(1);
    expect(res.body.details.tally.sms).toMatchObject({ delivered: 1, failed: 1, waiting: 0 });

    // asking again changes nothing and does not ask the provider about finished texts
    const again = await post(id, "/refresh-delivery");
    expect(again.body.checked).toBe(0);
    expect(again.body.details.tally.sms.delivered).toBe(1);
  });

  it("a pending answer changes nothing, and a provider outage says so", async () => {
    const id = await publishWithOneRefused();
    fetchSmsStatuses.mockResolvedValue({ ok: true, reports: [{ providerId: "a-1", status: "pending" }] });
    expect((await post(id, "/refresh-delivery")).body.updated).toBe(0);
    fetchSmsStatuses.mockResolvedValue({ ok: false });
    const res = await post(id, "/refresh-delivery");
    expect(res.status).toBe(502);
    expect((await get(id)).body.tally.sms.waiting).toBe(1);
  });

  it("resends to the failed student only, without asking to confirm", async () => {
    const first = await publishWithOneRefused();
    sendReportSMS.mockReset();
    sendReportSMS.mockResolvedValue({ status: "success", data: [{ id: "k-9" }] });

    const res = await post(first, "/resend-failed");
    expect(res.status).toBe(202);
    await getQueue().drain();

    expect(sendReportSMS).toHaveBeenCalledTimes(1);
    expect(sendReportSMS.mock.calls[0][0].fullName).toMatch(/kofi/i);
    const retry = await ReportPublication.findById(res.body.publicationId).select("+deliveries");
    expect(retry.status).toBe("completed");
    expect(String(retry.retryOf)).toBe(first);
    expect(retry.deliveries).toHaveLength(1);
    expect(retry.deliveries[0]).toMatchObject({ channel: "sms", status: "accepted", providerId: "k-9" });
  });

  it("has nothing to resend when nothing failed", async () => {
    sendReportSMS.mockResolvedValue({ status: "success", data: [{ id: "x" }] });
    const res = await as(request(app).post(`${base}/publish`), tok).send({
      sessionId: String(session._id), termId: String(term._id), levelId: String(level._id), type: "sms",
    });
    await getQueue().drain();
    const out = await post(res.body.publicationId, "/resend-failed");
    expect(out.status).toBe(400);
    expect((await get(res.body.publicationId)).body.canResend).toBe(false);
  });

  it("does not resend while the publication is still running", async () => {
    const id = await publishWithOneRefused();
    await ReportPublication.updateOne({ _id: id }, { status: "running" });
    expect((await post(id, "/resend-failed")).status).toBe(409);
  });

  it("says plainly when a publication was sent before delivery was recorded", async () => {
    const old = await ReportPublication.create({
      school: school._id, session: session._id, term: term._id, level: level._id, scope: "class", type: "sms",
      requestedBy: oid(), status: "completed", summary: { sms: { sent: 2, failed: 0, skipped: 0 } },
    });
    const res = await get(old._id);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ tracked: false, entries: [], canResend: false });
    expect((await post(old._id, "/refresh-delivery")).body.checked).toBe(0);
  });

  it("keeps one school out of another's publications", async () => {
    const id = await publishWithOneRefused();
    expect((await get(id, otherTok)).status).toBe(403);
    // right school, but a level that is not this publication's
    const wrongLevel = await make(Level, { school: school._id, session: session._id, term: term._id, subjects: [], students: [] });
    const res = await as(request(app).get(`${base}/publications/${id}?levelId=${wrongLevel._id}`), tok);
    expect(res.status).toBe(404);
    expect((await post(id, "/resend-failed", otherTok)).status).toBe(403);
  });

  it("refuses people who are not signed in", async () => {
    const id = await publishWithOneRefused();
    const res = await request(app).get(url(id));
    expect([401, 403]).toContain(res.status);
  });
});
