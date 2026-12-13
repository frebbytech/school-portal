// server.js
require("dotenv").config();
const router = require("express").Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const _ = require("lodash");
const StudentAuth = require("../models/studentAuthModel");
const { sendVerificationEmail } = require("../config/mail/mails");
const Student = require("../models/studentModel");
const Term = require("../models/termModel");
const expressAsyncHandler = require("express-async-handler");
const crypto = require("crypto");
const rateLimit = require("express-rate-limit");
const { studentLoginLimiter } = require("../middlewares/rateLimiters");
const { verifyJWT } = require("../middlewares/verifyJWT");
const { getPrincipal, requireMember, requireRoleEnforced } = require("../middlewares/authorize");
const { logger } = require("../common/logger");
const { issuedBeforeCutoff } = require("../common/studentSessions");
const School = require("../models/schoolModel");
const Parent = require("../models/parentModel");
const sendSMS = require("../config/sms/messenger").sendSMS;
const sendMail = require("../config/mail/mailer");
const { deliverMessage } = require("../common/messageDelivery");
const { isValidObjectId } = require("mongoose");
const { refreshCookieOptions, clearCookieOptions } = require("../common/cookies");

const STUDENT_REFRESH_PATH = "/api/frebbys/v1/student-auth/refresh";

// Helper functions
const generateAccessToken = (user) => {
  return jwt.sign(user, process.env.JWT_SECRET, {
    // expiresIn: process.env.ACCESS_TOKEN_EXPIRY,
    expiresIn: "15m",
  });
};

const generateRefreshToken = (user) => {
  return jwt.sign(user, process.env.REFRESH_TOKEN_SECRET, {
    expiresIn: process.env.REFRESH_TOKEN_EXPIRY,
  });
};

// Password reset helpers
const RESET_CODE_TTL_MS = 15 * 60 * 1000;
const MAX_RESET_ATTEMPTS = 5;

// 6-digit code from a cryptographically secure generator
const generateResetToken = () => crypto.randomInt(100000, 1000000).toString();

// Only a hash of the code is stored
const hashResetCode = (code) =>
  crypto.createHash("sha256").update(String(code)).digest("hex");

const codesMatch = (storedHash, code) => {
  if (!storedHash || code === undefined || code === null) return false;
  const a = Buffer.from(storedHash, "hex");
  const b = Buffer.from(hashResetCode(code), "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

const escapeHtml = (text) =>
  String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const NOTIFY_CHANNELS = ["none", "sms", "email", "both"];
const NOTIFY_TO = ["student", "parents", "both"];

// Send a new password to the student and/or their parents. The text is handed straight to the
// providers: no Message record is created, so the password is never stored or logged here.
async function notifyNewPassword({ student, schoolId, password, mustChange, channel, to }) {
  const wantStudent = to === "student" || to === "both";
  const wantParents = to === "parents" || to === "both";
  const numbers = [];
  const emails = [];
  if (wantStudent) {
    if (student.phonenumber) numbers.push(student.phonenumber);
    if (student.email) emails.push(student.email);
  }
  if (wantParents) {
    const parents = await Parent.find({ student: student._id, school: schoolId, active: { $ne: false } }, "phonenumber email").lean();
    for (const p of parents) {
      if (p.phonenumber) numbers.push(p.phonenumber);
      if (p.email) emails.push(p.email);
    }
  }
  const school = await School.findById(schoolId, "name").lean();
  const title = "Your new school portal password";
  const message =
    `${school?.name ? school.name + ": " : ""}the school portal password for student ${student.indexnumber} ` +
    `is now ${password}.` +
    (mustChange ? " You will be asked to choose a new password when you sign in." : "") +
    " Please keep it private.";
  const type = channel === "both" ? "both" : channel;
  const result = await deliverMessage({
    type,
    body: { title, message },
    numbers: [...new Set(numbers)],
    emails: [...new Set(emails)],
    // The email body is HTML and the SMS body is plain text, so only the email copy is escaped
    send: {
      sms: sendSMS,
      mail: (body, list) => sendMail({ ...body, message: escapeHtml(body.message) }, list),
    },
  });
  const wording = {
    sent: "The new password was accepted for delivery.",
    partial: "The new password was accepted for some recipients, but not all.",
    failed: "The new password could not be sent. Please give it to the student yourself.",
    "no-recipients": "Nobody has a contact detail for that, so nothing was sent. Please give the password to the student yourself.",
  };
  return {
    requested: true,
    status: result.status,
    sent: result.sent,
    failed: result.failed,
    message: wording[result.status] || wording.failed,
  };
}

const clearResetState = (student) => {
  student.resetToken = null;
  student.resetTokenExpiry = null;
  student.resetVerified = false;
  student.resetAttempts = 0;
};

// Limits password-reset abuse per IP (configurable for tests)
const resetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.RESET_RATE_LIMIT_MAX) || 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) =>
    res
      .status(429)
      .json({ message: "Too many attempts. Please try again later." }),
});

//@GET student by student id
// Requires a token (it used to be open: anyone could read any student's record by id).
// Staff of the student's school, or the student themselves, may read it.
router.get(
  "/:id",
  verifyJWT,
  requireMember,
  expressAsyncHandler(async (req, res) => {
    const id = req.params?.id;

    if (_.isEmpty(id)) {
      return res.status(400).json({ message: "Student ID is required" });
    }
    if (!isValidObjectId(id)) {
      return res.status(403).json("You do not have permission to perform this action.");
    }
    //Personal Info
    const student = await Student.findById(id)
      .populate({
        path: "school",
        select: [
          "address",
          "badge",
          "code",
          "email",
          "location",
          "motto",
          "name",
          "phonenumber",
          "region",
          "website",
        ],
      })
      .populate("level", ["level"]);
    if (_.isEmpty(student)) {
      return res.status(400).json("No Such Student exists");
    }

    // Same answer for "other school" and "someone else", so ids cannot be probed
    const principal = getPrincipal(req);
    const sameSchool = String(student.school?._id) === principal.schoolId;
    let allowed = sameSchool && principal.kind === "staff";
    if (sameSchool && principal.kind === "student") {
      const account = await StudentAuth.findById(principal.id).select("indexnumber");
      allowed =
        Boolean(account) &&
        String(account.indexnumber).toLowerCase() === String(student.indexnumber).toLowerCase();
    }
    if (!allowed) {
      return res.status(403).json("You do not have permission to perform this action.");
    }

    // (destructuring a Mongoose document does not copy its fields, so `school` was
    // undefined here and this route always failed with a server error)
    const school = student.school;
    const rest = student;

    const term = await Term.findOne({
      school: school._id,
      status: "current",
      active: true,
    }).populate("session");

    const currentTerm = {
      core: {
        name: term?.name,
        from: term?.from,
        to: term?.to,
        term: term?.term,
        academicYear: term?.academicYear,
        vacationDate: term?.vacationDate,
        reOpeningDate: term?.reOpeningDate,
        isPromotionTerm: term?.isPromotionTerm,
      },
      exams: term?.exams,
      termId: term?._id,
      sessionId: term?.session?._id,
      status: term?.status,
      active: term?.active,
    };

    res.status(200).json({
      student: rest?._doc,
      school: student?.school,
      session: currentTerm,
    });
  })
);

// ✅ LOGIN
router.post("/login", studentLoginLimiter, async (req, res) => {
  const { studentId, password } = req.body;

  const student = await StudentAuth.findOne({ indexnumber: studentId });
  if (!student)
    return res.status(401).json({ message: "Invalid student ID or password" });

  const isMatch = await bcrypt.compare(password, student?.password);
  if (!isMatch)
    return res.status(401).json({ message: "Invalid student ID or password" });

  const authStudent = await Student.findById(student._id)
    .populate({
      path: "school",
      select: [
        "address",
        "badge",
        "code",
        "email",
        "location",
        "motto",
        "name",
        "phonenumber",
        "region",
        "website",
      ],
    })
    .populate("level", ["level"]);

  // Deactivated students (never deleted) cannot sign in (finding H-1)
  if (authStudent?.active === false) {
    return res.status(403).json({
      message: "Your account has been deactivated. Please contact your school.",
    });
  }
  const { school, ...rest } = authStudent?._doc;

  const term = await Term.findOne({
    school: school._id,
    status: "current",
    active: true,
  }).populate("session");

  const currentTerm = {
    core: {
      name: term?.name,
      from: term?.from,
      to: term?.to,
      term: term?.term,
      academicYear: term?.academicYear,
      vacationDate: term?.vacationDate,
      reOpeningDate: term?.reOpeningDate,
      isPromotionTerm: term?.isPromotionTerm,
    },
    exams: term?.exams,
    termId: term._id,
    sessionId: term?.session?._id,
    status: term?.status,
    active: term?.active,
  };

  const data = {
    _id: authStudent._id,
    id: authStudent._id,
    school: school._id,
  };

  const fullName =
    _.capitalize(`${rest?.firstname} ${rest?.surname} ${rest?.othername}`) ||
    "No Name";

  const authUser = {
    student: {
      ...rest,
      fullName: fullName,
    },
    school: school,
    session: currentTerm,
  };
  const accessToken = generateAccessToken(data);
  const refreshToken = generateRefreshToken(data);

  req.user = data;

  // Send refresh token in HTTP-only cookie
  res.cookie("refresh_token", refreshToken, refreshCookieOptions(STUDENT_REFRESH_PATH));

  res.json({
    accessToken,
    data: authUser,
    mustChangePassword: student.mustChangePassword === true,
  });
});

// ✅ REFRESH TOKEN
router.post("/refresh", async (req, res) => {
  const refreshToken = req.cookies.refresh_token;

  if (!refreshToken)
    return res.status(401).json({ message: "Unauthorized access " });

  try {
    const decoded = jwt.verify(refreshToken, process.env.REFRESH_TOKEN_SECRET);

    if (!decoded || !decoded.id) {
      return res.status(401).json({ message: "Unauthorized access" });
    }
    const student = await StudentAuth.findById(decoded.id).select("-password");

    if (!student) return res.status(401).json({ message: "Invalid token" });
    // Signed out from the school's side: the cookie must not renew anything
    if (issuedBeforeCutoff(student.sessionsValidFrom, decoded.iat)) {
      return res.status(401).json({ message: "Your session was ended. Please sign in again." });
    }
    const authStudent = await Student.findById(student._id)
       .populate({
        path: "school",
        select: [
          "address",
          "badge",
          "code",
          "email",
          "location",
          "motto",
          "name",
          "phonenumber",
          "region",
          "website",
        ],
      })
      .populate("level", ["level"]);

    // Deactivated students (never deleted) cannot renew a session (finding H-1)
    if (authStudent?.active === false) {
      return res.status(401).json({ message: "Invalid token" });
    }
    const { school, ...rest } = authStudent?._doc;
    const term = await Term.findOne({
      school: school._id,
      status: "current",
      active: true,
    }).populate("session");

    const currentTerm = {
      core: {
        name: term?.name,
        from: term?.from,
        to: term?.to,
        term: term?.term,
        academicYear: term?.academicYear,
        vacationDate: term?.vacationDate,
        reOpeningDate: term?.reOpeningDate,
        isPromotionTerm: term?.isPromotionTerm,
      },
      exams: term?.exams,
      termId: term._id,
      sessionId: term?.session?._id,
      status: term?.status,
      active: term?.active,
    };

    const data = {
      _id: authStudent._id,
      id: authStudent._id,
      school: school._id,
    };

    const fullName =
      _.capitalize(`${rest?.firstname} ${rest?.surname} ${rest?.othername}`) ||
      "No Name";


    const authUser = {
      student: {
        ...rest,
        fullName: fullName,
      },
      school: school,
      session: currentTerm,
    };

    // Generate new access token
    const newAccessToken = generateAccessToken(data);
    req.user = data;

    res.json({
      token: newAccessToken,
      data: authUser,
      mustChangePassword: student.mustChangePassword === true,
    });
  } catch (err) {
    res.status(403).json({ message: "Token expired or invalid" });
  }
});

router.post("/logout", (req, res) => {
  req.user = null;
  // Must use the cookie's real name and the attributes it was set with, otherwise
  // the browser keeps it (finding H-2).
  res.clearCookie("refresh_token", clearCookieOptions(STUDENT_REFRESH_PATH));
  res.sendStatus(204);
});

// ✅ Request reset
router.post("/reset-password-request", resetLimiter, async (req, res) => {
  const { studentId } = req.body;

  const student = await StudentAuth.findOne({ indexnumber: studentId });
  if (!student) return res.status(404).json({ message: "Student not found" });

  const resetToken = generateResetToken();

  console.log(resetToken)

  student.resetToken = hashResetCode(resetToken);
  student.resetTokenExpiry = new Date(Date.now() + RESET_CODE_TTL_MS);
  student.resetVerified = false;
  student.resetAttempts = 0;
  await student.save();

  const sent = await sendVerificationEmail(student.email, resetToken);
  if (!sent) return res.status(500).json({ message: "Failed to send email" });

  res.json({ message: "Reset code sent" });
});

// ✅ Confirm code
router.post("/confirm-reset-code", resetLimiter, async (req, res) => {
  const { studentId, code } = req.body;
  const invalid = () =>
    res.status(400).json({ message: "Invalid or expired token" });

  const student = await StudentAuth.findOne({ indexnumber: studentId });
  if (
    !student ||
    !student.resetToken ||
    !student.resetTokenExpiry ||
    new Date() > student.resetTokenExpiry
  ) {
    return invalid();
  }

  if (!codesMatch(student.resetToken, code)) {
    student.resetAttempts = (student.resetAttempts || 0) + 1;
    // Too many wrong guesses: invalidate the code, a new one must be requested
    if (student.resetAttempts >= MAX_RESET_ATTEMPTS) clearResetState(student);
    await student.save();
    return invalid();
  }

  student.resetVerified = true;
  await student.save();

  res.json({ message: "Code confirmed" });
});

// ✅ Reset password (only after the emailed code has been confirmed)
router.post("/reset-password", resetLimiter, async (req, res) => {
  const { studentId, newPassword } = req.body;

  const student = await StudentAuth.findOne({ indexnumber: studentId });
  if (!student) return res.status(404).json({ message: "Student not found" });

  if (
    !student.resetVerified ||
    !student.resetToken ||
    !student.resetTokenExpiry ||
    new Date() > student.resetTokenExpiry
  ) {
    return res.status(400).json({ message: "Invalid or expired token" });
  }

  if (typeof newPassword !== "string" || newPassword.length < 6) {
    return res
      .status(400)
      .json({ message: "Password must be at least 6 characters" });
  }

  student.password = await bcrypt.hash(newPassword, 10);
  student.mustChangePassword = false;
  clearResetState(student);

  await student.save();
  res.json({ message: "Password reset successful" });
});

// Failed attempts only, per student per IP, so a classroom behind one IP is not locked out
const changePasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.RESET_RATE_LIMIT_MAX) || 10,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => `${req.ip}|${req.user?.id || ""}`,
  handler: (req, res) =>
    res.status(429).json({ message: "Too many attempts. Please try again later." }),
});

// ✅ A signed-in student changes their own password (needs the current one).
// Also clears the "still the default password" flag.
router.post(
  "/change-password",
  verifyJWT,
  (req, res, next) =>
    getPrincipal(req).kind === "student"
      ? next()
      : res.status(403).json({ message: "You do not have permission to perform this action." }),
  changePasswordLimiter,
  async (req, res) => {
    const { oldPassword, newPassword } = req.body || {};

    if (typeof oldPassword !== "string" || !oldPassword) {
      return res.status(400).json({ message: "Enter your current password" });
    }
    if (typeof newPassword !== "string" || newPassword.length < 8) {
      return res.status(400).json({ message: "New password must be at least 8 characters" });
    }
    if (newPassword === oldPassword) {
      return res.status(400).json({ message: "New password must be different from the current one" });
    }

    const student = await StudentAuth.findById(getPrincipal(req).id);
    if (!student) return res.status(404).json({ message: "Student not found" });

    if (!(await bcrypt.compare(oldPassword, student.password))) {
      return res.status(400).json({ message: "Current password is incorrect" });
    }

    student.password = await bcrypt.hash(newPassword, 10);
    student.mustChangePassword = false;
    clearResetState(student);
    await student.save();

    res.json({ message: "Password changed" });
  }
);

// An administrator sets a student's password by hand (the student forgot it and cannot use the
// emailed code, or has no email). `id` is the STUDENT's id (the one in the student page address).
// Same school only; everything else answers the same 404, so ids cannot be probed. By default the
// student must choose their own password at the next sign-in (`mustChangePassword`), because the
// administrator now knows it. Any pending reset code is cancelled. A device the student is already
// signed in on is not signed out (there is no server-side session list); it keeps working until its
// refresh cookie expires.
router.put(
  "/:id/password",
  verifyJWT,
  requireRoleEnforced("administrator"),
  expressAsyncHandler(async (req, res) => {
    const { password, mustChange, signOut, notify, notifyTo } = req.body || {};
    if (typeof password !== "string" || password.length < 8 || password.length > 128) {
      return res.status(400).json({ message: "Password must be 8 to 128 characters." });
    }
    if (mustChange !== undefined && typeof mustChange !== "boolean") {
      return res.status(400).json({ message: "mustChange must be true or false." });
    }
    if (signOut !== undefined && typeof signOut !== "boolean") {
      return res.status(400).json({ message: "signOut must be true or false." });
    }
    if (notify !== undefined && !NOTIFY_CHANNELS.includes(notify)) {
      return res.status(400).json({ message: "notify must be none, sms, email or both." });
    }
    if (notifyTo !== undefined && !NOTIFY_TO.includes(notifyTo)) {
      return res.status(400).json({ message: "notifyTo must be student, parents or both." });
    }

    const notFound = () => res.status(404).json({ message: "Student not found." });
    if (!isValidObjectId(req.params.id)) return notFound();
    const principal = getPrincipal(req);
    const student = await Student.findOne(
      { _id: req.params.id, school: principal.schoolId },
      "_id indexnumber firstname phonenumber email"
    );
    if (!student) return notFound();

    // The sign-in account has the same id as the student (the login looks the student up by it)
    const auth = await StudentAuth.findOne({ _id: student._id, school: principal.schoolId });
    if (!auth) {
      return res.status(404).json({ message: "This student has no sign-in account yet." });
    }

    auth.password = await bcrypt.hash(password, 10);
    auth.mustChangePassword = mustChange === undefined ? true : mustChange;
    clearResetState(auth);
    // Signing out is the default: whoever held the old password should not stay signed in
    const endSessions = signOut !== false;
    if (endSessions) auth.sessionsValidFrom = new Date();
    await auth.save();

    // Who did it and to whom, never the password
    logger.info("administrator set a student password", {
      by: principal.id,
      student: String(student._id),
      signedOut: endSessions,
      notify: notify || "none",
    });

    const parts = [
      auth.mustChangePassword
        ? "Password set. The student will be asked to choose a new one at the next sign-in."
        : "Password set.",
    ];
    if (endSessions) parts.push("The student was signed out of every device.");

    let notification = { requested: false };
    if (notify && notify !== "none") {
      notification = await notifyNewPassword({
        student,
        schoolId: principal.schoolId,
        password,
        mustChange: auth.mustChangePassword,
        channel: notify,
        to: notifyTo || "student",
      });
      parts.push(notification.message);
    }

    res.json({ message: parts.join(" "), signedOut: endSessions, notification });
  })
);

// End a student's sessions on every device. There is no per-device list to pick from (see
// common/studentSessions.js), so this is a cut-off: everything issued before now is refused.
router.post(
  "/:id/sign-out",
  verifyJWT,
  requireRoleEnforced("administrator"),
  expressAsyncHandler(async (req, res) => {
    const notFound = () => res.status(404).json({ message: "Student not found." });
    if (!isValidObjectId(req.params.id)) return notFound();
    const principal = getPrincipal(req);
    const student = await Student.findOne({ _id: req.params.id, school: principal.schoolId }, "_id");
    if (!student) return notFound();
    const auth = await StudentAuth.findOne({ _id: student._id, school: principal.schoolId });
    if (!auth) {
      return res.status(404).json({ message: "This student has no sign-in account yet." });
    }
    auth.sessionsValidFrom = new Date();
    await auth.save();
    logger.info("administrator signed a student out", { by: principal.id, student: String(student._id) });
    res.json({ message: "The student was signed out of every device." });
  })
);

module.exports = router;
