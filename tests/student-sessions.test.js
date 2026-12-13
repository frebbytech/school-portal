jest.mock("../config/sms/messenger", () => ({ sendSMS: jest.fn().mockResolvedValue(true) }));
jest.mock("../config/mail/mailer", () => jest.fn().mockResolvedValue(true));

const request = require("supertest");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const app = require("../app");
const Student = require("../models/studentModel");
const StudentAuth = require("../models/studentAuthModel");
const Parent = require("../models/parentModel");
const { sendSMS } = require("../config/sms/messenger");
const sendMail = require("../config/mail/mailer");
const { issuedBeforeCutoff } = require("../common/studentSessions");
const { createSchool, createUser, staffToken, studentToken } = require("./helpers");

const base = "/api/frebbys/v1";
const bearer = (req, token) => req.set("Authorization", `Bearer ${token}`);

// A student token issued `ago` seconds in the past
const oldToken = (stu, school, ago = 120) =>
  jwt.sign(
    { id: String(stu._id), _id: String(stu._id), school: String(school._id), iat: Math.floor(Date.now() / 1000) - ago },
    process.env.JWT_SECRET,
    { expiresIn: "15m" }
  );

describe("issuedBeforeCutoff", () => {
  const cutoff = new Date("2026-01-01T00:00:10Z");
  const at = (s) => Math.floor(cutoff.getTime() / 1000) + s;
  it("never ends a session when there is no cut-off", () => {
    expect(issuedBeforeCutoff(undefined, at(-100))).toBe(false);
  });
  it("ends a token issued before the cut-off and keeps one issued at or after it", () => {
    expect(issuedBeforeCutoff(cutoff, at(-1))).toBe(true);
    expect(issuedBeforeCutoff(cutoff, at(0))).toBe(false);
    expect(issuedBeforeCutoff(cutoff, at(5))).toBe(false);
  });
  it("ends a token that carries no issue time, because it cannot be shown to be newer", () => {
    expect(issuedBeforeCutoff(cutoff, undefined)).toBe(true);
  });
});

describe("ending a student's sessions and telling them the new password", () => {
  let school, otherSchool, admin, teacher, adminTok, teacherTok;
  let n = 0;

  const makeStudent = async (sch, extra = {}) => {
    n += 1;
    const stu = await new Student({
      school: sch._id,
      indexnumber: `ss${n}`,
      firstname: "Ama",
      surname: "Mensah",
      phonenumber: "0240000001",
      email: "ama@example.com",
      ...extra,
    }).save({ validateBeforeSave: false });
    await StudentAuth.create({
      _id: stu._id,
      school: sch._id,
      indexnumber: `ss${n}`,
      phonenumber: "0240000001",
      password: await bcrypt.hash("0240000001", 4),
      mustChangePassword: false,
    });
    return stu;
  };
  const readOwn = (stu, tok) => bearer(request(app).get(`${base}/student-auth/${stu._id}`), tok);
  const setPw = (id, body, tok = adminTok) =>
    bearer(request(app).put(`${base}/student-auth/${id}/password`), tok).send({ password: "Fresh-pass-77", ...body });

  beforeAll(async () => {
    school = await createSchool();
    otherSchool = await createSchool();
    admin = await createUser(school, "administrator");
    teacher = await createUser(school, "teacher");
    adminTok = staffToken(admin);
    teacherTok = staffToken(teacher);
  });
  beforeEach(() => {
    sendSMS.mockClear();
    sendMail.mockClear();
  });

  describe("session cut-off", () => {
    it("lets a student token through until the student is signed out, then refuses the old one", async () => {
      const stu = await makeStudent(school);
      const tok = oldToken(stu, school);
      expect((await readOwn(stu, tok)).status).toBe(200);

      const out = await bearer(request(app).post(`${base}/student-auth/${stu._id}/sign-out`), adminTok);
      expect(out.status).toBe(200);

      const after = await readOwn(stu, tok);
      expect(after.status).toBe(401);
      expect(JSON.stringify(after.body)).toMatch(/session was ended/i);
    });

    it("accepts a token issued after the sign-out, so the student can sign in again", async () => {
      const stu = await makeStudent(school);
      await bearer(request(app).post(`${base}/student-auth/${stu._id}/sign-out`), adminTok);
      const fresh = studentToken(stu._id, school);
      expect((await readOwn(stu, fresh)).status).toBe(200);
    });

    it("refuses a refresh cookie issued before the sign-out", async () => {
      process.env.REFRESH_TOKEN_SECRET = process.env.REFRESH_TOKEN_SECRET || "test-refresh-secret";
      const stu = await makeStudent(school);
      const cookie = jwt.sign(
        { id: String(stu._id), iat: Math.floor(Date.now() / 1000) - 120 },
        process.env.REFRESH_TOKEN_SECRET,
        { expiresIn: "1h" }
      );
      await bearer(request(app).post(`${base}/student-auth/${stu._id}/sign-out`), adminTok);
      const res = await request(app).post(`${base}/student-auth/refresh`).set("Cookie", `refresh_token=${cookie}`);
      expect(res.status).toBe(401);
      expect(res.body.message).toMatch(/session was ended/i);
    });

    it("signs out only that student", async () => {
      const a = await makeStudent(school);
      const b = await makeStudent(school);
      const tokB = oldToken(b, school);
      await bearer(request(app).post(`${base}/student-auth/${a._id}/sign-out`), adminTok);
      expect((await readOwn(b, tokB)).status).toBe(200);
    });

    it("only an administrator of the same school can do it, and a foreign or bad id is a 404", async () => {
      const stu = await makeStudent(school);
      const foreign = await makeStudent(otherSchool);
      const post = (id, tok) => bearer(request(app).post(`${base}/student-auth/${id}/sign-out`), tok);
      expect((await post(stu._id, teacherTok)).status).toBe(403);
      expect((await post(stu._id, studentToken(stu._id, school))).status).toBe(403);
      expect((await request(app).post(`${base}/student-auth/${stu._id}/sign-out`)).status).toBe(401);
      expect((await post(foreign._id, adminTok)).status).toBe(404);
      expect((await post("not-an-id", adminTok)).status).toBe(404);
      const saved = await StudentAuth.findById(stu._id);
      expect(saved.sessionsValidFrom).toBeUndefined();
    });

    it("setting a password signs the student out by default, and can leave sessions alone", async () => {
      const a = await makeStudent(school);
      const b = await makeStudent(school);
      const tokA = oldToken(a, school);
      const tokB = oldToken(b, school);
      const resA = await setPw(a._id, {});
      expect(resA.status).toBe(200);
      expect(resA.body.signedOut).toBe(true);
      const resB = await setPw(b._id, { signOut: false });
      expect(resB.body.signedOut).toBe(false);
      expect((await readOwn(a, tokA)).status).toBe(401);
      expect((await readOwn(b, tokB)).status).toBe(200);
    });

    it("rejects a signOut that is not true or false", async () => {
      const stu = await makeStudent(school);
      expect((await setPw(stu._id, { signOut: "yes" })).status).toBe(400);
    });
  });

  describe("sending the new password", () => {
    it("sends nothing unless asked", async () => {
      const stu = await makeStudent(school);
      const res = await setPw(stu._id, {});
      expect(res.body.notification).toEqual({ requested: false });
      expect(sendSMS).not.toHaveBeenCalled();
      expect(sendMail).not.toHaveBeenCalled();
    });

    it("sends an SMS to the student, with the school, the student ID and the password", async () => {
      const stu = await makeStudent(school);
      const res = await setPw(stu._id, { notify: "sms" });
      expect(res.status).toBe(200);
      expect(sendSMS).toHaveBeenCalledTimes(1);
      expect(sendMail).not.toHaveBeenCalled();
      const [body, numbers] = sendSMS.mock.calls[0];
      expect(numbers).toEqual(["0240000001"]);
      expect(body.message).toContain("Fresh-pass-77");
      expect(body.message).toContain(stu.indexnumber);
      expect(res.body.notification.status).toBe("sent");
      expect(res.body.message).toMatch(/accepted for delivery/);
    });

    it("sends an email, and escapes the password in the HTML body", async () => {
      const stu = await makeStudent(school);
      const res = await setPw(stu._id, { notify: "email", password: "a<b>&c-1234" });
      expect(res.status).toBe(200);
      expect(sendSMS).not.toHaveBeenCalled();
      const [body, emails] = sendMail.mock.calls[0];
      expect(emails).toEqual(["ama@example.com"]);
      expect(body.message).toContain("a&lt;b&gt;&amp;c-1234");
      expect(body.message).not.toContain("a<b>");
    });

    it("sends both, and reaches the parents when asked", async () => {
      const stu = await makeStudent(school);
      await Parent.create({ school: school._id, student: stu._id, phonenumber: "0551111111", email: "mum@example.com" });
      await Parent.create({ school: school._id, student: stu._id, phonenumber: "0552222222", active: false });
      const res = await setPw(stu._id, { notify: "both", notifyTo: "both" });
      expect(res.status).toBe(200);
      expect(sendSMS.mock.calls[0][1].sort()).toEqual(["0240000001", "0551111111"]);
      expect(sendMail.mock.calls[0][1].sort()).toEqual(["ama@example.com", "mum@example.com"]);
    });

    it("tells the admin when nobody has a contact detail, and still sets the password", async () => {
      const stu = await makeStudent(school, { phonenumber: undefined, email: undefined });
      const res = await setPw(stu._id, { notify: "sms", notifyTo: "parents" });
      expect(res.status).toBe(200);
      expect(res.body.notification.status).toBe("no-recipients");
      expect(res.body.message).toMatch(/nothing was sent/);
      expect(sendSMS).not.toHaveBeenCalled();
      const saved = await StudentAuth.findById(stu._id);
      expect(await bcrypt.compare("Fresh-pass-77", saved.password)).toBe(true);
    });

    it("still sets the password when the provider fails, and says so", async () => {
      const stu = await makeStudent(school);
      sendSMS.mockResolvedValueOnce(false);
      const res = await setPw(stu._id, { notify: "sms" });
      expect(res.status).toBe(200);
      expect(res.body.notification.status).toBe("failed");
      expect(res.body.message).toMatch(/could not be sent/);
      const saved = await StudentAuth.findById(stu._id);
      expect(await bcrypt.compare("Fresh-pass-77", saved.password)).toBe(true);
    });

    it("does not send to a parent of another school's student record", async () => {
      const stu = await makeStudent(school);
      await Parent.create({ school: otherSchool._id, student: stu._id, phonenumber: "0559999999" });
      await setPw(stu._id, { notify: "sms", notifyTo: "parents" });
      expect(sendSMS).not.toHaveBeenCalled();
    });

    it("rejects an unknown channel or recipient before changing anything", async () => {
      const stu = await makeStudent(school);
      expect((await setPw(stu._id, { notify: "fax" })).status).toBe(400);
      expect((await setPw(stu._id, { notify: "sms", notifyTo: "everyone" })).status).toBe(400);
      const saved = await StudentAuth.findById(stu._id);
      expect(await bcrypt.compare("Fresh-pass-77", saved.password)).toBe(false);
    });
  });
});
