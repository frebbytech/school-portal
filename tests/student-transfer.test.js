const request = require("supertest");
const mongoose = require("mongoose");

const app = require("../app");
const Session = require("../models/sessionModel");
const Term = require("../models/termModel");
const Level = require("../models/levelModel");
const Student = require("../models/studentModel");
const { createSchool, createUser, staffToken } = require("./helpers");

const base = "/api/frebbys/v1";
const oid = () => new mongoose.Types.ObjectId();
const as = (req, token) => req.set("Authorization", `Bearer ${token}`);
const make = (Model, data) => new Model(data).save({ validateBeforeSave: false });

describe("moving a student to another class", () => {
  let school, otherSchool, adminTok, teacherTok, otherAdminTok, session, term1, term2, a, b, c, foreign, student;

  beforeAll(async () => {
    school = await createSchool();
    otherSchool = await createSchool();
    adminTok = staffToken(await createUser(school, "administrator"));
    teacherTok = staffToken(await createUser(school, "teacher"));
    otherAdminTok = staffToken(await createUser(otherSchool, "administrator"));
    session = await make(Session, { school: school._id });
    term1 = await make(Term, { school: school._id, session: session._id, active: true, status: "current" });
    term2 = await make(Term, { school: school._id, session: session._id, active: false });
    const lvl = (term, name) => make(Level, { school: school._id, session: session._id, term: term._id, level: { name, type: "A" }, students: [] });
    a = await lvl(term1, "Class 1");
    b = await lvl(term1, "Class 2");
    c = await lvl(term2, "Class 2 (next term)");
    const s2 = await make(Session, { school: otherSchool._id });
    const t2 = await make(Term, { school: otherSchool._id, session: s2._id, active: true });
    foreign = await make(Level, { school: otherSchool._id, session: s2._id, term: t2._id, level: { name: "X", type: "A" }, students: [] });
  });

  beforeEach(async () => {
    student = await make(Student, { indexnumber: `s${oid().toString().slice(-10)}`, school: school._id, firstname: "Ama", surname: "Mensah", active: true, level: a._id });
    await Level.updateOne({ _id: a._id }, { $set: { students: [student._id] } });
    await Level.updateOne({ _id: b._id }, { $set: { students: [] } });
  });

  const move = (to, tok = adminTok) =>
    as(request(app).put(`${base}/students`), tok).send({ _id: String(student._id), type: "academic", academic: {}, level: String(to._id) });
  const members = async (l) => (await Level.findById(l._id)).students.map(String);

  it("takes the student off the old class list and puts them on the new one", async () => {
    const res = await move(b);
    expect(res.status).toBe(200);
    expect(String((await Student.findById(student._id)).level)).toBe(String(b._id));
    expect(await members(a)).toEqual([]);
    expect(await members(b)).toEqual([String(student._id)]);
  });

  it("does not list the student twice when saved again to the same class", async () => {
    await move(b);
    await move(b);
    expect(await members(b)).toEqual([String(student._id)]);
  });

  it("keeps a move inside one term", async () => {
    const res = await move(c);
    expect(res.status).toBe(400);
    expect(String((await Student.findById(student._id)).level)).toBe(String(a._id));
    expect(await members(a)).toEqual([String(student._id)]);
  });

  it("refuses another school's class, and anyone who is not an administrator", async () => {
    expect((await move(foreign)).status).toBe(403);
    expect((await move(b, teacherTok)).status).toBe(403);
    expect((await move(b, otherAdminTok)).status).toBe(403);
    expect(await members(a)).toEqual([String(student._id)]);
  });
});
