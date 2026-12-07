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
const uniq = (p) => `${p}${oid().toString().slice(-10)}`;

describe("student list: one page at a time", () => {
  let school, admin, teacher, adminTok, teacherTok, session, term, level1, level2, students;

  beforeAll(async () => {
    school = await createSchool();
    admin = await createUser(school, "administrator");
    teacher = await createUser(school, "teacher");
    adminTok = staffToken(admin);
    teacherTok = staffToken(teacher);
    session = await make(Session, { school: school._id });
    term = await make(Term, { school: school._id, session: session._id, active: true, status: "current" });
    const mk = (firstname, surname, extra = {}) =>
      make(Student, { indexnumber: uniq("s"), school: school._id, firstname, surname, gender: "female", active: true, ...extra });
    students = {
      ama: await mk("Ama", "Mensah"),
      kofi: await mk("Kofi", "Boateng"),
      esi: await mk("Esi", "Acheampong"),
      yaw: await mk("Yaw", "Owusu"),
      gone: await mk("Gone", "Zed", { active: false }),
    };
    level1 = await make(Level, {
      school: school._id, session: session._id, term: term._id, teacher: teacher._id,
      level: { name: "Class 1", type: "A" }, students: [students.ama._id, students.kofi._id, students.gone._id],
    });
    level2 = await make(Level, {
      school: school._id, session: session._id, term: term._id,
      level: { name: "Class 2", type: "B" }, students: [students.esi._id, students.yaw._id],
    });
  });

  const list = (q, tok = adminTok) =>
    as(request(app).get(`${base}/levels/students/page?session=${session._id}&term=${term._id}${q}`), tok);
  // The student model stores surnames in lower case; compare them with a capital letter
  const names = (res) => res.body.map((s) => s.surname.charAt(0).toUpperCase() + s.surname.slice(1));

  it("returns the first page in surname order with the total in a header, without inactive students", async () => {
    const res = await list("&limit=3");
    expect(res.status).toBe(200);
    expect(names(res)).toEqual(["Acheampong", "Boateng", "Mensah"]);
    expect(res.headers["x-total-count"]).toBe("4");
    expect(res.body[0]).toMatchObject({ levelName: "Class 2B", fullName: "ACHEAMPONG ESI" });
    const page2 = await list("&limit=3&page=2");
    expect(names(page2)).toEqual(["Owusu"]);
  });

  it("asks for a page even when none is named (25 a page), and caps the page size", async () => {
    const res = await list("");
    expect(res.headers["x-page-size"]).toBe("25");
    expect((await list("&limit=500")).headers["x-page-size"]).toBe("100");
    expect((await list("&limit=0")).status).toBe(400);
  });

  it("searches by every word typed, in any order, and treats the text as plain text", async () => {
    expect(names(await list("&search=mensah%20ama"))).toEqual(["Mensah"]);
    expect(names(await list("&search=OWU"))).toEqual(["Owusu"]);
    expect(await list("&search=.*")).toHaveProperty("body", []);
    const res = await list("&search=a&limit=2");
    expect(res.headers["x-total-count"]).toBe("4");
  });

  it("filters by class, and refuses a class outside the school", async () => {
    expect(names(await list(`&level=${level2._id}`))).toEqual(["Acheampong", "Owusu"]);
    expect((await list(`&level=${oid()}`)).status).toBe(403);
  });

  it("shows a teacher only their own class", async () => {
    const res = await list("", teacherTok);
    expect(names(res)).toEqual(["Boateng", "Mensah"]);
    expect((await list(`&level=${level2._id}`, teacherTok)).status).toBe(403);
  });

  it("returns nothing for a session or term of another school", async () => {
    const other = await createSchool();
    const otherAdmin = await createUser(other, "administrator");
    const res = await list("", staffToken(otherAdmin));
    expect(res.body).toEqual([]);
  });
});
