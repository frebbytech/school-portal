const request = require("supertest");
const mongoose = require("mongoose");

const app = require("../app");
const Session = require("../models/sessionModel");
const Term = require("../models/termModel");
const Level = require("../models/levelModel");
const Student = require("../models/studentModel");
const Fee = require("../models/feeModel");
const CurrentFee = require("../models/currentFeeModel");
const { createSchool, createUser, staffToken } = require("./helpers");

const base = "/api/frebbys/v1";
const oid = () => new mongoose.Types.ObjectId();
const as = (req, token) => req.set("Authorization", `Bearer ${token}`);
const make = (Model, data) => new Model(data).save({ validateBeforeSave: false });
const uniq = (p) => `${p}${oid().toString().slice(-10)}`;

// Owner decision 2026-12-07: a fee unpaid in an earlier term is carried to the next one for
// every student who was in the class that term, even if no fee record was ever made. A
// student who joined later is not charged for terms before they joined.
describe("fees carried to the next term", () => {
  let school, adminTok, session, term1, term2, lvl1, lvl2, never, partly, joined;

  beforeAll(async () => {
    school = await createSchool();
    adminTok = staffToken(await createUser(school, "administrator"));
    session = await make(Session, { school: school._id });
    term1 = await make(Term, { school: school._id, session: session._id, status: "archived", from: new Date("2026-01-10") });
    term2 = await make(Term, { school: school._id, session: session._id, status: "current", active: true, from: new Date("2026-05-10") });
    const mk = (n) => make(Student, { indexnumber: uniq(n), school: school._id, firstname: n });
    never = await mk("never"); // in the class in term 1, nothing paid, no fee record
    partly = await mk("partly"); // in the class in term 1, paid 100 on a record
    joined = await mk("joined"); // joined in term 2 only
    lvl1 = await make(Level, { school: school._id, session: session._id, term: term1._id, level: { name: "Class 1", type: "A" }, students: [never._id, partly._id] });
    lvl2 = await make(Level, { school: school._id, session: session._id, term: term2._id, level: { name: "Class 1", type: "A" }, students: [never._id, partly._id, joined._id] });
    await make(Fee, { school: school._id, session: session._id, term: term1._id, level: lvl1._id, amount: [{ name: "Tuition", amount: 300 }] });
    await make(Fee, { school: school._id, session: session._id, term: term2._id, level: lvl2._id, amount: [{ name: "Tuition", amount: 500 }] });
    await make(CurrentFee, { school: school._id, session: session._id, term: term1._id, level: lvl1._id, student: partly._id, payment: [{ paid: 100 }] });
  });

  const info = (student) =>
    as(request(app).post(`${base}/current-fees/student`), adminTok).send({
      session: String(session._id), term: String(term2._id), level: String(lvl2._id), student: String(student._id),
    });
  const pay = (id, paid) => as(request(app).post(`${base}/current-fees`), adminTok).send({ _id: String(id), payment: { paid } });

  it("charges the earlier term to a student who was in the class, with or without a fee record", async () => {
    const a = await info(never);
    expect(a.body.previous).toMatchObject({ fees: 300, paid: 0, remaining: 300 });
    expect(a.body.totalOutstanding).toBe(800);
    const b = await info(partly);
    expect(b.body.previous).toMatchObject({ fees: 300, paid: 100, remaining: 200 });
  });

  it("does not charge the terms before a student joined", async () => {
    const c = await info(joined);
    expect(c.body.previous).toMatchObject({ fees: 0, remaining: 0 });
    expect(c.body.totalOutstanding).toBe(500);
  });

  it("applies a payment to the earlier term first, making its record when there was none", async () => {
    const rec = (await info(never)).body.current._id;
    expect(await CurrentFee.countDocuments({ student: never._id, term: term1._id })).toBe(0);
    const res = await pay(rec, 350);
    expect(res.status).toBe(200);
    const old = await CurrentFee.findOne({ student: never._id, term: term1._id });
    expect(old.payment.map((p) => p.paid)).toEqual([300]);
    expect(String(old.level)).toBe(String(lvl1._id));
    const now = await CurrentFee.findById(rec);
    expect(now.payment.map((p) => p.paid)).toEqual([50]);
    expect((await info(never)).body.totalOutstanding).toBe(450);
  });

  it("still refuses more than is owed in total, and records nothing", async () => {
    const rec = (await info(partly)).body.current._id;
    const res = await pay(rec, 701); // owes 200 + 500
    expect(res.status).toBe(400);
    expect((await CurrentFee.findById(rec)).payment).toHaveLength(0);
    expect((await CurrentFee.findOne({ student: partly._id, term: term1._id })).payment.map((p) => p.paid)).toEqual([100]);
  });
});
