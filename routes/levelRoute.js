const router = require("express").Router();
const asyncHandler = require("express-async-handler");
const Level = require("../models/levelModel");
const User = require("../models/userModel");
const Examination = require("../models/examinationModel");
const Notification = require("../models/notificationModel");
const Department = require("../models/departmentModel");
const House = require("../models/houseModel");
const Student = require("../models/studentModel");
const Subject = require("../models/subjectModel");
const Attendance = require("../models/attendanceModel");
const _ = require("lodash");
const {
  Types: { ObjectId },
} = require("mongoose");
const {
  getAttendanceByGender,
  processGeneralWeeklyAttendance,
} = require("../config/helper");
const sendMail = require("../config/mail/mailer");
const { notifyUser } = require("../common/notify");
const { LEVEL_OPTIONS } = require("../config/helper");
const { isValidObjectId } = require("mongoose");
const Grade = require("../models/gradeModel");
const { withPagination } = require("../common/pagination");
const { searchFilter } = require("../common/studentSearch");
const School = require("../models/schoolModel");
const { cleanClassOrder, planClasses, resolveChoices } = require("../common/promotion");
const { feeByLevel, owingByStudent, owingTotals } = require("../common/promotionFees");
const CurrentFee = require("../models/currentFeeModel");
const Fee = require("../models/feeModel");
const { accessibleLevelIds } = require("../middlewares/access");
const {
  requireStaff,
  requireMember,
  requireRoleEnforced,
  getPrincipal,
  pickFields,
  authzEnabled,
} = require("../middlewares/authorize");
const {
  termInSchool,
  sessionInSchool,
  levelInSchool,
  subjectInSchool,
  staffInSchool,
  allInSchool,
} = require("../middlewares/tenant");

const adminOnly = requireRoleEnforced("administrator");
const FORBIDDEN = "You do not have permission to perform this action.";
const LEVEL_CREATABLE_FIELDS = [
  "session",
  "term",
  "department",
  "teacher",
  "fee",
  "level",
  "initials",
  "subjects",
  "grades",
  "rollNumber",
  "attendance",
];
const MAX_BATCH = 200;
const schoolOf = (req) => getPrincipal(req).schoolId;

/** session and term query/body values must be valid ids of the caller's school. */
const sessionTermOk = async (req, session, term) =>
  isValidObjectId(session) &&
  isValidObjectId(term) &&
  (await sessionInSchool(req, session)) &&
  (await termInSchool(req, term));

//@GET all current level by current school session
router.get(
  "/session",
  requireStaff,
  asyncHandler(async (req, res) => {
    const { session, term } = req.query;
    if (!(await sessionTermOk(req, session, term))) return res.status(403).json(FORBIDDEN);

    const levels = await Level.find({
      school: schoolOf(req),
      session: new ObjectId(session),
      term: new ObjectId(term),
      active: true,
    })
      .populate({
        path: "students",
        match: { active: true },
      })
      .populate("subjects") // Populate subjects
      .populate("grades") // Populate grades
      .populate("fee") // Populate fees
      .populate({
        path: "teacher",
        select: ["firstname", "lastname", "profile"],
      }); // Populate Teacher

    const modifiedLevels = levels.sort(
      (a, b) =>
        LEVEL_OPTIONS.indexOf(a?.level?.name) -
        LEVEL_OPTIONS.indexOf(b?.level?.name)
    );

    const currentSubjects = await Subject.find({
      session: new ObjectId(session),
      term: new ObjectId(term),
    }).countDocuments();

    if (_.isEmpty(modifiedLevels)) {
      return res.status(200).json({
        students: [],
        subjects: currentSubjects,
        levelsOption: [],
        fees: [],
        levelSummary: {
          noOfLevels: 0,
          noOfSubjects: 0,
          noOfAssignedTeachers: 0,
        },
      });
    }

    const selectedLevels = modifiedLevels?.map(
      ({ _id, level, fee, students, subjects, teacher }) => {
        return {
          _id,
          level,
          type: `${level?.name}${level?.type || ""}`,
          noOfStudents: students?.length,
          noOfSubjects: subjects?.length,
          teacher: {
            _id: teacher?._id,
            fullName: teacher?.fullname,
            profile: teacher?.profile,
          },
          fee: _.isUndefined(fee)
            ? null
            : {
                _id: fee?._id,
                levelId: _id,
                levelName: `${level?.name}${level?.type || ""}`,
                amount: fee?.amount || 0,
                fees: _.sumBy(fee?.amount, (fees) => fees.amount),
              },
        };
      }
    );

    // NUMBER OF LEVELS
    const noOfLevels = levels.length;

    //NUMBER OF ASSIGNED TEACHERS
    const modifiedTeachers = _.filter(levels, "teacher");
    const noOfAssignedTeachers = _.isEmpty(modifiedTeachers)
      ? 0
      : modifiedTeachers.length;

    //SUBJECTS
    const subjects = _.flatMap(levels, "subjects");
    //FEES
    const fees = _.compact(_.map(selectedLevels, "fee"));

    //STUDENTS
    const modifiedStudents = levels.flatMap(({ _id, students, level }) => {
      return students.map((student) => {
        return {
          ...student._doc,
          fullName: student.fullName,
          levelId: _id,
          levelName: `${level?.name}${level.type || ""}`,
        };
      });
    });

    const departments = await Department.find({
      school: req.user.school,
      active: true,
    }).select("_id name");
    const houses = await House.find({
      school: req.user.school,
      active: true,
    }).select("_id name");

    res.status(200).json({
      students: modifiedStudents,
      subjects: currentSubjects,
      fees,
      departments,
      houses,
      levelsOption: selectedLevels,
      levelSummary: {
        noOfLevels,
        noOfSubjects: subjects?.length,
        noOfAssignedTeachers,
      },
    });
  })
);

//Get dashboard info
router.get(
  "/dashboard-info",
  requireMember,
  asyncHandler(async (req, res) => {
    const { session, term } = req.query;
    if (!(await sessionTermOk(req, session, term))) return res.status(403).json(FORBIDDEN);

    //No of teachers
    const noOfTeachers = await User.find({
      school: req.user.school,
      role: "teacher",
    }).countDocuments({ active: true });

    //No of levels
    const levels = await Level.find({
      school: req.user.school,
      session: new ObjectId(session),
      term: new ObjectId(term),
    })
      .populate({
        path: "students",
        match: { active: true },
      })
      .populate("subjects") // Populate subjects
      .populate("grades"); // Populate grades

    //No of Students
    const students = _.flatMap(levels, "students");

    const maleCount = students?.filter((student) => {
      return student?.gender === "male";
    });

    const femaleCount = students?.filter((student) => {
      return student?.gender === "female";
    });

    const attendances = levels.flatMap(async (level) => {
      const attendance = await Attendance.find({
        level: new ObjectId(level?._id),
      })
        .populate({
          path: "level",
          select: "level",
        })
        .select(["date", "status"]);

      const data = attendance.map((at) => {
        return {
          level: level?.levelName,
          date: at?.date,
          status: at?.status,
        };
      });

      return data;
    });

    const allAttendances = await Promise.all(attendances);

    const modifiedAttendance = _.flatMap(allAttendances);
    const weeklyAttendances =
      processGeneralWeeklyAttendance(modifiedAttendance);
    const genderAttendance = getAttendanceByGender(modifiedAttendance);

    //No of Levels
    const noOfLevels = levels.length;

    // No of Subjects
    const subjects = await Subject.find({
      session,
      term,
    }).countDocuments();

    const dashboardInfo = {
      teachers: noOfTeachers,
      levels: noOfLevels,
      courses: subjects,
      students: students?.length,
      studentCount: {
        male: maleCount?.length,
        female: femaleCount?.length,
      },
      weeklyAttendances,
      genderAttendance,
    };

    res.status(200).json(dashboardInfo);
  })
);
//@GET all current level by current school session
router.get(
  "/",
  requireStaff,
  asyncHandler(async (req, res) => {
    const id = req.query.id;
    const level = isValidObjectId(id)
      ? await Level.findOne({ _id: id, school: schoolOf(req) })
          .populate({
            path: "students",
            match: { active: true },
          })
          .populate("subjects") // Populate subjects
          .populate("grades") // Populate grades
      : null;

    if (!level) return res.status(200).json(null);

    if (level.students?.length !== 0) {
      const modifiedStudents = level?.students.map((student) => {
        return {
          ...student?._doc,
          fullName: student.fullName,
          levelId: id,
          levelName: `${level.level?.name}${level.level?.type}`,
        };
      });

      const modifiedLevel = {
        ...level?._doc,
        students: modifiedStudents,
      };
      // //console.log(modifiedLevel);
      return res.status(200).json(modifiedLevel);
    }

    res.status(200).json(level);
  })
);
//@GET all current level by current school session
router.get(
  "/previous",
  requireStaff,
  asyncHandler(async (req, res) => {
    const { session, term, student } = req.query;
    if (!(await sessionTermOk(req, session, term))) return res.status(200).json([]);

    const levels = await Level.find({
      school: schoolOf(req),
      session,
      term,
    })
      .populate({
        path: "students",
        match: { active: true },
      })
      .select("level");

    let modifiedLevel = [];

    if (student) {
      modifiedLevel = levels?.map((level) => {
        const students = level?.students?.map((student) => ({
          _id: student?._id,
          indexnumber: student?.indexnumber,
          firstname: student?.firstname,
          surname: student?.surname,
          othername: student?.othername,
          dateofbirth: student?.dateofbirth,
          gender: student?.gender,
          email: student?.email,
          phonenumber: student?.phonenumber,
          address: student?.address,
          residence: student?.residence,
          nationality: student?.nationality,
        }));

        return {
          _id: level?._id,
          level: level?.level,
          file: level?.levelName,
          data: students,
        };
      });
    } else {
      modifiedLevel = levels?.map((level) => {
        return {
          _id: level?._id,
          levelName: level?.levelName,
          ...level?.level,
        };
      });
    }

    res.status(200).json(modifiedLevel);
  })
);

//@GET all current subjects by level id
router.get(
  "/subject",
  requireStaff,
  asyncHandler(async (req, res) => {
    const levelId = req.query.levelId;
    const subjects = isValidObjectId(levelId)
      ? await Level.findOne({ _id: levelId, school: schoolOf(req) }).select("subjects grades")
      : null;
    // console.log(subjects);

    res.status(200).json(subjects);
  })
);

//@GET all current level by current school session
//@GET One page of the current term's students (the student list screen).
// ?session=&term= (required), ?level= (one class), ?search= (words), ?page=&limit=
// (default page 1, 25 a page, at most 100). Only active students, ordered by surname.
// An administrator sees every class, a teacher only their own.
router.get(
  "/students/page",
  requireStaff,
  asyncHandler(async (req, res) => {
    const { session, term, level, search } = req.query;
    if (!(await sessionTermOk(req, session, term))) return res.status(200).json([]);

    // Ask for a page even when the caller did not
    if (req.query.page === undefined && req.query.limit === undefined) req.query.page = "1";
    if (req.query.limit === undefined) req.query.limit = "25";

    let allowed = await accessibleLevelIds(req);
    if (level) {
      if (!isValidObjectId(level) || !allowed.some((id) => String(id) === String(level))) {
        return res.status(403).json(FORBIDDEN);
      }
      allowed = [level];
    }

    const levels = await Level.find({
      school: schoolOf(req),
      session: new ObjectId(session),
      term: new ObjectId(term),
      _id: { $in: allowed },
    }).select("students level");

    const levelOf = new Map();
    for (const l of levels) {
      for (const id of l.students || []) if (!levelOf.has(String(id))) levelOf.set(String(id), l);
    }

    const filter = { _id: { $in: [...levelOf.keys()] }, school: schoolOf(req), active: true };
    const text = searchFilter(search);
    if (text) Object.assign(filter, text);

    const students = await withPagination(
      req,
      res,
      Student.find(filter).sort({ surname: 1, firstname: 1, _id: 1 }),
      () => Student.countDocuments(filter),
      { maxLimit: 100, defaultLimit: 25 }
    );

    res.status(200).json(
      students.map((student) => {
        const l = levelOf.get(String(student._id));
        return {
          ...student._doc,
          fullName: student.fullName,
          levelId: l?._id,
          levelName: `${l?.level?.name || ""}${l?.level?.type || ""}`,
        };
      })
    );
  })
);

// ---- Promotion at the end of the year -------------------------------------------------

const MAX_PROMOTION_CHOICES = 3000;

// The classes of an old term and a new one, with what promotion would do to each class.
const promotionPlan = async (req, { fromSession, fromTerm, toSession, toTerm }) => {
  if (
    !(await sessionTermOk(req, fromSession, fromTerm)) ||
    !(await sessionTermOk(req, toSession, toTerm))
  ) {
    return { forbidden: true };
  }
  if (String(fromTerm) === String(toTerm)) {
    return { error: "Choose a different term to promote into." };
  }
  const school = await School.findById(schoolOf(req)).select("classOrder");
  const [fromLevels, toLevels] = await Promise.all([
    Level.find({ school: schoolOf(req), session: fromSession, term: fromTerm }).select("level students"),
    Level.find({ school: schoolOf(req), session: toSession, term: toTerm }).select("level students"),
  ]);
  return {
    order: school?.classOrder || [],
    fromLevels,
    toLevels,
    plan: planClasses(school?.classOrder || [], fromLevels, toLevels),
  };
};

const className = (l) => `${l?.level?.name || ""}${l?.level?.type || ""}`;

//@GET the order classes move up in
router.get(
  "/class-order",
  requireStaff,
  asyncHandler(async (req, res) => {
    const school = await School.findById(schoolOf(req)).select("classOrder");
    // The class names this school has used, so the screen can offer the ones not yet ordered
    const known = await Level.distinct("level.name", { school: schoolOf(req) });
    res.status(200).json({
      order: school?.classOrder || [],
      known: known.filter((n) => typeof n === "string" && n.trim()).sort(),
    });
  })
);

//@PUT save the order classes move up in (administrators)
router.put(
  "/class-order",
  adminOnly,
  asyncHandler(async (req, res) => {
    const { order, error } = cleanClassOrder(req.body?.order);
    if (error) return res.status(400).json({ message: error });
    await School.updateOne({ _id: schoolOf(req) }, { $set: { classOrder: order } });
    res.status(200).json({ order });
  })
);

//@POST what promotion would do: each class of the old term, its students, and where they go
router.post(
  "/promotion/preview",
  adminOnly,
  asyncHandler(async (req, res) => {
    const found = await promotionPlan(req, req.body || {});
    if (found.forbidden) return res.status(403).json(FORBIDDEN);
    if (found.error) return res.status(400).json({ message: found.error });

    const ids = found.fromLevels.flatMap((l) => l.students || []);
    const placed = new Map();
    for (const l of found.toLevels) for (const id of l.students || []) placed.set(String(id), l);

    const students = await Student.find({ _id: { $in: ids }, school: schoolOf(req), active: true })
      .sort({ surname: 1, firstname: 1, _id: 1 })
      .select("surname firstname othername indexnumber gender");
    const byId = new Map(students.map((s) => [String(s._id), s]));

    // Fees: what each class of the new term charges (null = no fee set yet) and what each
    // student still owes on the records they already have, from every earlier term.
    const studentIds = students.map((s) => s._id);
    const records = await CurrentFee.find({ student: { $in: studentIds } }).select("student level term payment");
    // Every class the student was listed in, so a term with no fee record still counts
    const classes = await Level.find({ school: schoolOf(req), students: { $in: studentIds } }).select("students term");
    const wanted = new Set(studentIds.map(String));
    const memberships = classes.flatMap((c) =>
      (c.students || []).filter((id) => wanted.has(String(id))).map((id) => ({ student: id, level: c._id, term: c.term }))
    );
    const levelIds = [
      ...new Set([
        ...records.map((r) => String(r.level)),
        ...memberships.map((m) => String(m.level)),
        ...found.toLevels.map((l) => String(l._id)),
      ]),
    ];
    const feeDocs = await Fee.find({ level: { $in: levelIds } }).select("level amount");
    const feeOfLevel = feeByLevel(levelIds, feeDocs);
    const owing = owingByStudent(records, feeOfLevel, memberships, req.body.toTerm);
    const target = (l) => (l ? { _id: l._id, name: className(l), fee: feeOfLevel.get(String(l._id)) ?? null } : null);

    res.status(200).json({
      order: found.order,
      classes: found.plan.map((line) => {
        const listed = (line.from.students || []).map((id) => byId.get(String(id))).filter(Boolean);
        return {
          levelId: line.from._id,
          levelName: className(line.from),
          graduates: line.graduates,
          problem: line.problem,
          promoteTo: target(line.promoteTo),
          repeatTo: target(line.repeatTo),
          owing: owingTotals(listed.map((s) => s._id), owing),
          students: listed.map((s) => ({
            _id: s._id,
            fullName: s.fullName,
            indexnumber: s.indexnumber,
            owing: owing.get(String(s._id)) || 0,
            placedIn: placed.has(String(s._id)) ? className(placed.get(String(s._id))) : "",
          })),
        };
      }),
    });
  })
);

//@POST promote the chosen students (administrators). Every choice is checked before
// anything is written; the destination is always worked out here, never taken from the
// browser; a student already placed in the new term is left alone, so running it twice
// changes nothing.
router.post(
  "/promotion",
  adminOnly,
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    const choices = Array.isArray(body.choices) ? body.choices : [];
    if (body.confirm !== true) {
      return res.status(400).json({ message: "Promotion must be confirmed by an administrator." });
    }
    if (choices.length === 0 || choices.length > MAX_PROMOTION_CHOICES) {
      return res.status(400).json({ message: `Send between 1 and ${MAX_PROMOTION_CHOICES} students.` });
    }
    if (choices.some((c) => !isValidObjectId(c?.student) || typeof c?.action !== "string")) {
      return res.status(400).json({ message: "Every choice needs a student and an action." });
    }

    const found = await promotionPlan(req, body);
    if (found.forbidden) return res.status(403).json(FORBIDDEN);
    if (found.error) return res.status(400).json({ message: found.error });

    const classOf = new Map();
    for (const l of found.fromLevels) for (const id of l.students || []) classOf.set(String(id), String(l._id));
    const placed = new Set();
    for (const l of found.toLevels) for (const id of l.students || []) placed.add(String(id));

    const activeIds = new Set(
      (
        await Student.find({ _id: { $in: choices.map((c) => c.student) }, school: schoolOf(req), active: true }).select("_id")
      ).map((s) => String(s._id))
    );
    // A student who has already graduated (so is no longer active) is simply skipped when
    // "graduate" is sent again; any other choice for an inactive student is a mistake.
    const usable = choices.filter((c) => activeIds.has(String(c.student)));
    const inactive = choices.filter((c) => !activeIds.has(String(c.student)));
    const result = resolveChoices({ choices: usable, plan: found.plan, classOf, placed });
    for (const c of inactive) {
      if (c.action === "graduate") result.skipped.push(String(c.student));
      else result.problems.push({ student: String(c.student), reason: "The student is not active in this school." });
    }

    if (result.problems.length) {
      return res.status(400).json({
        message: `${result.problems.length} student(s) cannot be promoted as chosen. Nothing was changed.`,
        problems: result.problems.slice(0, 50),
      });
    }

    // Group by destination class: one write per class.
    const into = new Map();
    for (const m of result.moves) into.set(m.to, [...(into.get(m.to) || []), m.student]);
    for (const [to, students] of into) {
      await Student.updateMany({ _id: { $in: students }, school: schoolOf(req) }, { $set: { level: to } });
      await Level.updateOne({ _id: to, school: schoolOf(req) }, { $addToSet: { students: { $each: students } } });
    }
    if (result.graduates.length) {
      // Graduates are deactivated, never deleted; their records stay and they keep their last class.
      await Student.updateMany({ _id: { $in: result.graduates }, school: schoolOf(req) }, { $set: { active: false } });
    }

    const count = (action) => choices.filter((c) => c.action === action).length;
    res.status(200).json({
      promoted: result.moves.filter((m) => choices.find((c) => String(c.student) === m.student)?.action === "promote").length,
      repeated: result.moves.filter((m) => choices.find((c) => String(c.student) === m.student)?.action === "repeat").length,
      graduated: result.graduates.length,
      alreadyPlaced: result.skipped.length,
      asked: { promote: count("promote"), repeat: count("repeat"), graduate: count("graduate") },
    });
  })
);

router.get(
  "/:id",
  requireStaff,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const level = isValidObjectId(id)
      ? await Level.findOne({ _id: id, school: schoolOf(req) })
          .populate({
            path: "students",
            match: { active: true },
          })
          .populate("subjects") // Populate subjects
          .populate("grades") // Populate grades
          .populate("fee") // Populate fees
          .populate({
            path: "teacher",
            select: ["firstname", "lastname", "profile"],
          }) // Populate Teacher
      : null;

    res.status(200).json(level);
  })
);

router.post(
  "/students/all",
  requireStaff,
  asyncHandler(async (req, res) => {
    const { sessionId, termId } = req.body || {};
    if (!(await sessionTermOk(req, sessionId, termId))) return res.status(200).json([]);

    const AllStudents = await Level.find({
      school: schoolOf(req),
      session: new ObjectId(sessionId),
      term: new ObjectId(termId),
    }).populate({
      path: "students",
      match: { active: true },
    });

    if (_.isEmpty(AllStudents)) {
      return res.status(200).json([]);
    }

    const modifiedStudents = AllStudents.flatMap(({ _id, students, level }) => {
      return students.map((student) => {
        return {
          ...student._doc,
          fullName: student.fullName,
          levelId: _id,
          levelName: `${level?.name}${level.type}`,
        };
      });
    });

    res.status(200).json(modifiedStudents);
  })
);

//Generate next term level details if not exists
router.post(
  "/generate",
  adminOnly,
  asyncHandler(async (req, res) => {
    const { sessionId, termId } = req.body || {};
    if (!(await sessionTermOk(req, sessionId, termId))) return res.status(403).json(FORBIDDEN);

    //FInd if current level exists
    const currentLevels = await Level.find({
      school: schoolOf(req),
      session: sessionId,
      term: termId,
    });

    if (!_.isEmpty(currentLevels)) {
      return res.status(200).json([]);
    }

    //find prevoius levels
    //FInd if levels exists
    const levels = await Level.find({
      school: schoolOf(req),
      session: sessionId,
    });

    if (_.isEmpty(levels)) {
      return res.status(200).json([]);
    }

    //GET all existing students
    const previousLevels = await Level.find({
      school: schoolOf(req),
      session: sessionId,
    });

    const selectedLevels = previousLevels.map(({ level }) => {
      return {
        levelName: `${level.name}${level.type}`,
      };
    });

    // //Merge all levels with same name
    const mergedLevels = _.values(
      _.merge(_.keyBy(selectedLevels, "levelName"))
    );

    //GENERATE New Level info
    const students = mergedLevels.map(
      ({ level, teacher, subjects, students, grades }) => {
        return {
          session: sessionId,
          term: termId,
          teacher,
          level,
          subjects,
          grades,
          students: _.uniqWith(students, _.isEqual),
          rollNumber: students?.length || 0,
          attendance: 0,
        };
      }
    );

    //ADD Students to new class
    const newLevels = await Level.insertMany(students);

    //GENERATE examination info of students
    const newStudents = newLevels.flatMap(({ _id, students }) => {
      return students.map((student) => {
        return {
          school: schoolOf(req),
          session: sessionId,
          term: termId,
          level: _id,
          student: student?._id,
          scores: [],
          overallScore: 0,
          comments: {},
        };
      });
    });

    await Examination.insertMany(newStudents);

    res.sendStatus(201);
  })
);

//@POST add new level to current school session
router.post(
  "/",
  adminOnly,
  asyncHandler(async (req, res) => {
    const newLevel = pickFields(req.body, LEVEL_CREATABLE_FIELDS);

    const referencesOk =
      (await sessionTermOk(req, newLevel.session, newLevel.term)) &&
      (newLevel.teacher == null || (await staffInSchool(req, newLevel.teacher, "teacher"))) &&
      (await allInSchool(Grade, req, newLevel.grades)) &&
      (newLevel.department === undefined ||
        (await allInSchool(Department, req, newLevel.department)));
    if (!referencesOk) return res.status(403).json(FORBIDDEN);

    const level = await Level.create({
      ...newLevel,
      school: schoolOf(req),
      createdBy: getPrincipal(req).id,
    });

    if (_.isEmpty(level)) {
      return res.status(404).json("Error creating new levels.Try again later");
    }

    res.status(201).json("New Level created successfully!!!");
  })
);
//@POST add new level to current school session
router.post(
  "/many",
  adminOnly,
  asyncHandler(async (req, res) => {
    const { session, term, levels } = req.body || {};

    if (
      !Array.isArray(levels) ||
      levels.length === 0 ||
      levels.length > MAX_BATCH ||
      !(await sessionTermOk(req, session, term)) ||
      !(await allInSchool(
        Level,
        req,
        levels.filter((l) => l?.importStudents).map((l) => l?.previousLevelId)
      ))
    ) {
      return res.status(403).json(FORBIDDEN);
    }

    const existingLevels = await Level.find({
      school: req.user.school,
      session,
      term,
      level: {
        $in: _.map(levels, (level) => ({
          name: level.name,
          type: level.type,
          initials: level.initials,
        })),
      },
    }).select(["level", "school", "session", "term"]);

    if (!_.isEmpty(existingLevels)) {
      return res.status(400).json({
        isDuplicateError: true,
        message: `Some Levels already exist.Please check and try again.`,
        data: _.map(existingLevels, "levelName"),
      });
    }

    const modifiedLevels = levels.map(async (level) => {
      if (!_.isEmpty(level?.previousLevelId) && level?.importStudents) {
        const previousLevel = await Level.findOne({
          _id: level?.previousLevelId,
          school: req.user.school,
        }).select(["students"]);
        const newLevel = await Level.create({
          school: req.user.school,
          session,
          term,
          level: {
            name: level.name,
            type: level.type,
            initials: level.initials,
          },
          initials: level.initials,
          students: previousLevel?.students || [],
          createdBy: req.user?.id,
        });
        await Student.updateMany(
          {
            school: req.user.school,
            _id: {
              $in: previousLevel?.students,
            },
          },
          {
            $set: {
              level: newLevel?._id,
            },
          }
        );
        return newLevel;
      } else {
        const newLevel = await Level.create({
          school: req.user.school,
          level: {
            name: level.name,
            type: level.type,
            initials: level.initials,
          },
          initials: level.initials,
          session,
          term,
          createdBy: req.user?.id,
        });

        return newLevel;
      }
    });

    const newLevels = await Promise.all(modifiedLevels);

    if (_.isEmpty(newLevels)) {
      return res.status(404).json("Error creating new levels.Try again later");
    }

    res.status(201).json("News Level created successfully!!!");
  })
);

router.put(
  "/",
  adminOnly,
  asyncHandler(async (req, res) => {
    const updatedLevel = req.body || {};
    if (
      !isValidObjectId(updatedLevel._id) ||
      (updatedLevel.teacher != null &&
        !(await staffInSchool(req, updatedLevel.teacher, "teacher")))
    ) {
      return res.status(404).json("Error updating level info.Try again later");
    }

    const level = await Level.findOneAndUpdate(
      { _id: updatedLevel._id, school: schoolOf(req) },
      {
        $set: {
          level: updatedLevel?.level,
          teacher: updatedLevel?.teacher,
        },
      },
      {
        new: true,
      }
    );

    if (_.isEmpty(level)) {
      return res.status(404).json("Error updating level info.Try again later");
    }

    res.status(201).json("Level details updated successfully!!!");
  })
);

router.put(
  "/grade",
  adminOnly,
  asyncHandler(async (req, res) => {
    const { levels, grade } = req.body || {};

    if (
      !Array.isArray(levels) ||
      levels.length === 0 ||
      !isValidObjectId(grade) ||
      !(await allInSchool(Level, req, levels)) ||
      !(await allInSchool(Grade, req, grade))
    ) {
      return res.status(403).json(FORBIDDEN);
    }

    const level = await Level.updateMany(
      {
        school: schoolOf(req),
        _id: {
          $in: levels,
        },
      },
      {
        $set: {
          grades: new ObjectId(grade),
        },
      },
      {
        new: true,
      }
    );

    if (_.isEmpty(level)) {
      return res.status(404).json("Error assigning grades.Try again later");
    }

    res.status(201).json("Grades Assigned Successfully!!!");
  })
);

router.delete(
  "/",
  adminOnly,
  asyncHandler(async (req, res) => {
    const { id } = req.query;
    const deletedLevel = isValidObjectId(id)
      ? await Level.findOneAndDelete({ _id: id, school: schoolOf(req) })
      : null;

    if (_.isEmpty(deletedLevel)) {
      return res.status(404).json("Error removing level info.Try again later");
    }

    res.status(201).json(" Level has been removed successfully!!!");
  })
);

// Used to pass the request body straight to `deleteMany` as the filter, so a body
// without `ids` (the admin client sends a bare array) matched, and deleted, EVERY
// level of EVERY school. Now: a list of level ids of the caller's school, nothing else.
router.post(
  "/delete/many",
  adminOnly,
  asyncHandler(async (req, res) => {
    const ids = Array.isArray(req.body) ? req.body : req.body?.ids;
    if (!Array.isArray(ids) || ids.length === 0 || !ids.every((id) => isValidObjectId(id))) {
      return res.status(404).json("Error removing levels info.Try again later");
    }

    const deletedLevels = await Level.deleteMany({
      _id: { $in: ids },
      school: schoolOf(req),
    });

    if (!deletedLevels?.deletedCount) {
      return res.status(404).json("Error removing levels info.Try again later");
    }

    res.status(201).json(" Levels Removed!");
  })
);

////////////......................SUBJECTS........................\\\\\\\\\\\\\\

//@POST add new subjects to current level

router.put(
  "/subject",
  adminOnly,
  asyncHandler(async (req, res) => {
    const { levelId, subjects } = req.body || {};

    if (!Array.isArray(subjects) || !(await levelInSchool(req, levelId))) {
      return res.status(404).send("Error creating new Subjects.Try again later");
    }
    for (const subject of subjects) {
      if (!(await subjectInSchool(req, subject))) return res.status(403).json(FORBIDDEN);
    }

    const newSubjects = await Level.findOneAndUpdate(
      { _id: levelId, school: schoolOf(req) },
      { subjects: _.map(subjects, (subject) => new ObjectId(subject)) }
    );
    if (_.isEmpty(newSubjects)) {
      return res
        .status(404)
        .send("Error creating new Subjects.Try again later");
    }

    res.status(201).json("New Courses Added !!!");
  })
);

//@GET Teacher current level
router.post(
  "/assign-teacher",
  requireStaff,
  asyncHandler(async (req, res) => {
    const { sessionId, termId, teacher } = req.body || {};
    const principal = getPrincipal(req);

    if (!(await sessionTermOk(req, sessionId, termId)) || !isValidObjectId(teacher)) {
      return res.status(403).json(FORBIDDEN);
    }
    // a teacher can look up only their own class
    if (authzEnabled() && principal.role === "teacher" && teacher !== principal.id) {
      return res.status(403).json(FORBIDDEN);
    }

    // (`level` is an embedded object, not a reference, so it is not populated)
    const level = await Level.findOne({
      school: principal.schoolId,
      session: new ObjectId(sessionId),
      term: new ObjectId(termId),
      teacher: new ObjectId(teacher),
    });

    const modifiedLevel = {
      _id: level?._id || "",
      type: level ? `${level.level?.name}${level.level?.type}` : "",
    };

    res.status(200).json(modifiedLevel);
  })
);

//@PUT Assign a Teacher
router.put(
  "/assign-teacher",
  adminOnly,
  asyncHandler(async (req, res) => {
    const { _id, teacher } = req.body || {};

    if (!(await staffInSchool(req, teacher, "teacher", { activeOnly: true }))) {
      return res.status(400).json("Error assigning Level.Try again later");
    }

    const isLevelAssigned = isValidObjectId(_id)
      ? await Level.findOne({ _id, school: schoolOf(req) }).populate({
          path: "teacher",
          select: ["firstname", "lastname", "profile"],
        })
      : null;

    if (!isLevelAssigned) {
      return res.status(400).json("Error assigning Level.Try again later");
    }

    if (!_.isEmpty(isLevelAssigned.teacher)) {
      return res
        .status(400)
        .json(`Level already assigned to ${isLevelAssigned.teacher?.fullname}`);
    }

    const level = await Level.findOneAndUpdate(
      { _id, school: schoolOf(req) },
      {
        $set: {
          teacher,
        },
      },
      {
        new: true,
      }
    );

    if (_.isEmpty(level)) {
      return res.status(400).json("Error assigning Level.Try again later");
    }

    await notifyUser(
      { Notification, User, sendMail },
      {
        userId: teacher,
        notification: {
          school: req.user.school,
          session: isLevelAssigned?.session,
          term: isLevelAssigned?.term,
          type: "Information",
          title: `Level Assignment - ${level?.levelName}`,
          description: `You have been assigned to ${level?.levelName} as Form Master.`,
          album: null,
          link: "/course/level",
          createdBy: req.user.id,
        },
        title: `Level Assignment - ${level?.levelName}`,
        message: `You have been assigned to ${level?.levelName} as Form Master. Please login to your dashboard to view more details.`,
      }
    );

    res.status(201).json("Level has been assigned successfully!!!");
  })
);

router.put(
  "/unassign-teacher",
  adminOnly,
  asyncHandler(async (req, res) => {
    const id = req.query.id;
    const level = isValidObjectId(id)
      ? await Level.findOneAndUpdate(
          { _id: id, school: schoolOf(req) },
          { $set: { teacher: null } }
        )
      : null;

    if (_.isEmpty(level)) {
      return res.status(404).json("Error updating info.Try again later");
    }

    // nobody was assigned, so there is nobody to tell
    if (!level.teacher) {
      return res.status(201).json("Changes Saved!!!");
    }

    await notifyUser(
      { Notification, User, sendMail },
      {
        userId: level?.teacher,
        notification: {
          school: req.user.school,
          session: level?.session,
          term: level?.term,
          type: "Information",
          title: "Level Unassignment",
          description: `You have been unassigned from ${level?.levelName} as Form Master. If this is a mistake, please contact the administrator.`,
          album: null,
          link: "/course/level",
          createdBy: req.user.id,
        },
        title: "Level Unassignment",
        message: `You have been unassigned from ${level?.levelName} as Form Master. If this is a mistake, please contact the administrator.`,
      }
    );

    res.status(201).json("Changes Saved!!!");
  })
);

// Birthdays

router.get(
  "/recent/birthday",
  requireMember,
  asyncHandler(async (req, res) => {
    const targetDate = new Date();
    const month = targetDate.getMonth();
    const day = targetDate.getDate();

    // return res.status(200).json([]);

    const students = await Student.find({
      school: getPrincipal(req).schoolId,
      $expr: {
        $and: [
          { $eq: [{ $month: { $toDate: "$dateofbirth" } }, month + 1] }, // +1 since JS months are 0-based
          { $eq: [{ $dayOfMonth: { $toDate: "$dateofbirth" } }, day] },
        ],
      },
      active: true,
    });

    const bds = students.map((student) => {
      return {
        _id: student?._id,
        profile: student?.profile,
        fullname: student?.fullName,
        dob: student?.dateofbirth,
      };
    });

    res.status(200).json(bds);
  })
);

module.exports = router;
