const request = require("supertest");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");

const app = require("../app");
const Student = require("../models/studentModel");
const StudentAuth = require("../models/studentAuthModel");
const { createSchool, createUser, staffToken, studentToken } = require("./helpers");

const base = "/api/frebbys/v1";
const bearer = (req, token) => req.set("Authorization", `Bearer ${token}`);

describe("an administrator sets a student's password", () => {
  let school, otherSchool, admin, teacher, adminTok, teacherTok, student, auth;

  const makeStudent = async (sch, n) => {
    const stu = await new Student({
      school: sch._id,
      indexnumber: `pw${n}`,
      firstname: "Ama",
      surname: "Mensah",
      phonenumber: "0240000000",
    }).save({ validateBeforeSave: false });
    const a = await StudentAuth.create({
      _id: stu._id, // a student and their sign-in account share one id
      school: sch._id,
      indexnumber: `pw${n}`,
      phonenumber: "0240000000",
      password: await bcrypt.hash("0240000000", 4),
      mustChangePassword: false,
      resetToken: "somehash",
      resetTokenExpiry: new Date(Date.now() + 60000),
      resetVerified: true,
    });
    return { stu, a };
  };
  const put = (id, body, tok = adminTok) => bearer(request(app).put(`${base}/student-auth/${id}/password`), tok).send(body);

  beforeAll(async () => {
    school = await createSchool();
    otherSchool = await createSchool();
    admin = await createUser(school, "administrator");
    teacher = await createUser(school, "teacher");
    adminTok = staffToken(admin);
    teacherTok = staffToken(teacher);
    ({ stu: student, a: auth } = await makeStudent(school, "1"));
  });

  it("sets the password, asks the student to change it, and cancels a pending reset code", async () => {
    const res = await put(student._id, { password: "Set-by-admin-1" });
    expect(res.status).toBe(200);
    expect(res.body.message).toMatch(/choose a new one/);
    const saved = await StudentAuth.findById(auth._id);
    expect(await bcrypt.compare("Set-by-admin-1", saved.password)).toBe(true);
    expect(saved.mustChangePassword).toBe(true);
    expect(saved.resetToken == null).toBe(true);
    expect(saved.resetVerified).toBe(false);
  });

  it("can set it without forcing a change", async () => {
    const res = await put(student._id, { password: "Keep-this-one-1", mustChange: false });
    expect(res.status).toBe(200);
    expect((await StudentAuth.findById(auth._id)).mustChangePassword).toBe(false);
  });

  it("refuses a short, long or missing password and a non-boolean flag", async () => {
    for (const body of [{}, { password: "short" }, { password: "x".repeat(129) }, { password: 12345678 }, { password: "long-enough-1", mustChange: "yes" }]) {
      expect((await put(student._id, body)).status).toBe(400);
    }
  });

  it("only an administrator: a teacher, a student and a signed-out caller are refused", async () => {
    const before = (await StudentAuth.findById(auth._id)).password;
    expect((await put(student._id, { password: "Teacher-try-1" }, teacherTok)).status).toBe(403);
    expect((await put(student._id, { password: "Student-try-1" }, studentToken(auth._id, school))).status).toBe(403);
    expect((await request(app).put(`${base}/student-auth/${student._id}/password`).send({ password: "Nobody-try-1" })).status).toBe(401);
    expect((await StudentAuth.findById(auth._id)).password).toBe(before);
  });

  it("another school's student, an unknown id and a bad id all answer 404", async () => {
    const { stu: foreign, a: foreignAuth } = await makeStudent(otherSchool, "2");
    const before = (await StudentAuth.findById(foreignAuth._id)).password;
    expect((await put(foreign._id, { password: "Cross-school-1" })).status).toBe(404);
    expect((await put(new mongoose.Types.ObjectId(), { password: "Unknown-id-1" })).status).toBe(404);
    expect((await put("not-an-id", { password: "Bad-id-12345" })).status).toBe(404);
    expect((await StudentAuth.findById(foreignAuth._id)).password).toBe(before);
  });

  it("a student with no sign-in account says so", async () => {
    const lonely = await new Student({ school: school._id, indexnumber: "pw-none", firstname: "Kofi", surname: "Boakye" }).save({ validateBeforeSave: false });
    const res = await put(lonely._id, { password: "No-account-12" });
    expect(res.status).toBe(404);
    expect(res.body.message).toMatch(/no sign-in account/);
  });
});
