const request = require("supertest");
const mongoose = require("mongoose");

const app = require("../app");
const Session = require("../models/sessionModel");
const Term = require("../models/termModel");
const Level = require("../models/levelModel");
const Student = require("../models/studentModel");
const School = require("../models/schoolModel");
const Fee = require("../models/feeModel");
const CurrentFee = require("../models/currentFeeModel");
const { createSchool, createUser, staffToken } = require("./helpers");

const base = "/api/frebbys/v1";
const oid = () => new mongoose.Types.ObjectId();
const as = (req, token) => req.set("Authorization", `Bearer ${token}`);
const make = (Model, data) => new Model(data).save({ validateBeforeSave: false });

describe("end-of-year promotion", () => {
  let school, adminTok, teacherTok, otherAdminTok, s1, t1, s2, t2, old1, old3, new1, new2, stu;

  beforeAll(async () => {
    school = await createSchool();
    const other = await createSchool();
    adminTok = staffToken(await createUser(school, "administrator"));
    teacherTok = staffToken(await createUser(school, "teacher"));
    otherAdminTok = staffToken(await createUser(other, "administrator"));
    s1 = await make(Session, { school: school._id });
    t1 = await make(Term, { school: school._id, session: s1._id });
    s2 = await make(Session, { school: school._id });
    t2 = await make(Term, { school: school._id, session: s2._id, active: true, status: "current" });
    const lvl = (s, t, name, students = []) =>
      make(Level, { school: school._id, session: s._id, term: t._id, level: { name, type: "A" }, students });
    const mk = (n, extra = {}) => make(Student, { indexnumber: `p${oid().toString().slice(-9)}${n}`, school: school._id, firstname: `F${n}`, surname: `S${n}`, active: true, ...extra });
    stu = { a: await mk("a"), b: await mk("b"), c: await mk("c"), gone: await mk("g", { active: false }) };
    old1 = await lvl(s1, t1, "Class 1", [stu.a._id, stu.b._id, stu.gone._id]);
    old3 = await lvl(s1, t1, "Class 3", [stu.c._id]);
    new1 = await lvl(s2, t2, "Class 1");
    new2 = await lvl(s2, t2, "Class 2");
    await Student.updateMany({ _id: { $in: [stu.a._id, stu.b._id, stu.gone._id] } }, { level: old1._id });
    await Student.updateOne({ _id: stu.c._id }, { level: old3._id });
    // Fees: Class 1A charged 100 last year and Ama paid 40; this year only Class 1A has a fee (120)
    await make(Fee, { school: school._id, session: s1._id, term: t1._id, level: old1._id, amount: [{ name: "Tuition", amount: 100 }] });
    await make(Fee, { school: school._id, session: s2._id, term: t2._id, level: new1._id, amount: [{ name: "Tuition", amount: 120 }] });
    await make(CurrentFee, { school: school._id, session: s1._id, term: t1._id, level: old1._id, student: stu.a._id, payment: [{ paid: 40 }] });
  });

  const terms = () => ({ fromSession: String(s1._id), fromTerm: String(t1._id), toSession: String(s2._id), toTerm: String(t2._id) });
  const preview = (tok = adminTok) => as(request(app).post(`${base}/levels/promotion/preview`), tok).send(terms());
  const promote = (choices, extra = {}, tok = adminTok) =>
    as(request(app).post(`${base}/levels/promotion`), tok).send({ ...terms(), confirm: true, choices, ...extra });
  const members = async (l) => (await Level.findById(l._id)).students.map(String);

  it("keeps the class order: staff read it, only an administrator saves it, bad lists are refused", async () => {
    expect((await as(request(app).put(`${base}/levels/class-order`), teacherTok).send({ order: ["Class 1"] })).status).toBe(403);
    expect((await as(request(app).put(`${base}/levels/class-order`), adminTok).send({ order: ["Class 1", "class 1"] })).status).toBe(400);
    const ok = await as(request(app).put(`${base}/levels/class-order`), adminTok).send({ order: ["Class 1", "Class 2", "Class 3"] });
    expect(ok.status).toBe(200);
    expect((await as(request(app).get(`${base}/levels/class-order`), teacherTok)).body.order).toEqual(["Class 1", "Class 2", "Class 3"]);
    expect((await School.findById(school._id)).classOrder).toEqual(["Class 1", "Class 2", "Class 3"]);
  });

  it("previews each class with its active students and where they would go", async () => {
    const res = await preview();
    expect(res.status).toBe(200);
    const one = res.body.classes.find((c) => c.levelName === "Class 1A");
    expect(one.students.map((s) => s.fullName)).toEqual(["SA FA", "SB FB"]); // inactive student left out
    expect(one.promoteTo.name).toBe("Class 2A");
    expect(one.repeatTo.name).toBe("Class 1A");
    expect(res.body.classes.find((c) => c.levelName === "Class 3A")).toMatchObject({ graduates: true });
  });

  it("shows what each class will charge (or that no fee is set) and what students already owe", async () => {
    const one = (await preview()).body.classes.find((c) => c.levelName === "Class 1A");
    expect(one.repeatTo).toMatchObject({ name: "Class 1A", fee: 120 });
    expect(one.promoteTo).toMatchObject({ name: "Class 2A", fee: null }); // no fee set yet, not "free"
    expect(one.students.find((s) => s.fullName === "SA FA").owing).toBe(60);
    // No fee record for Kofi: arrears are counted from fee records only, as on the payment screen
    expect(one.students.find((s) => s.fullName === "SB FB").owing).toBe(0);
    expect(one.owing).toEqual({ total: 60, students: 1 });
  });

  it("is for administrators of this school, between two different terms", async () => {
    expect((await preview(teacherTok)).status).toBe(403);
    expect((await preview(otherAdminTok)).status).toBe(403);
    const same = await as(request(app).post(`${base}/levels/promotion/preview`), adminTok).send({ ...terms(), toSession: String(s1._id), toTerm: String(t1._id) });
    expect(same.status).toBe(400);
  });

  it("needs an explicit confirmation and changes nothing when any choice is wrong", async () => {
    expect((await promote([{ student: String(stu.a._id), action: "promote" }], { confirm: false })).status).toBe(400);
    const bad = await promote([
      { student: String(stu.a._id), action: "promote" },
      { student: String(stu.c._id), action: "promote" }, // the final class cannot be promoted
    ]);
    expect(bad.status).toBe(400);
    expect(bad.body.problems).toHaveLength(1);
    expect(await members(new2)).toEqual([]);
    expect(String((await Student.findById(stu.a._id)).level)).toBe(String(old1._id));
  });

  it("promotes, repeats and graduates; old classes keep their lists; running it again changes nothing", async () => {
    const choices = [
      { student: String(stu.a._id), action: "promote" },
      { student: String(stu.b._id), action: "repeat" },
      { student: String(stu.c._id), action: "graduate" },
    ];
    const res = await promote(choices);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ promoted: 1, repeated: 1, graduated: 1, alreadyPlaced: 0 });
    expect(await members(new2)).toEqual([String(stu.a._id)]);
    expect(await members(new1)).toEqual([String(stu.b._id)]);
    expect(String((await Student.findById(stu.a._id)).level)).toBe(String(new2._id));
    expect(String((await Student.findById(stu.b._id)).level)).toBe(String(new1._id));
    const grad = await Student.findById(stu.c._id);
    expect(grad.active).toBe(false);
    expect(String(grad.level)).toBe(String(old3._id));
    expect(await members(old1)).toContain(String(stu.a._id)); // history stays

    const again = await promote(choices);
    expect(again.status).toBe(200);
    expect(again.body.alreadyPlaced).toBe(3); // two already placed, one already graduated
    expect(await members(new2)).toEqual([String(stu.a._id)]);
  });
});
