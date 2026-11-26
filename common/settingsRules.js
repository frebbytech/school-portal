const { body, query } = require("express-validator");
const { validate, text, boolean, isoDate } = require("./validation");
const { ValidationError } = require("./errors");

/**
 * Rules for the settings screens: school details, holidays, and the headmaster and
 * report-template sections of a term. Like the other validators they only CHECK input.
 */

// A text field that may be left empty ("" is "not set"), but is text and not too long.
const optionalText = (field, max) => text("body", field, { optional: true, min: 0, max });

const schoolRules = validate(
  text("body", "name", { optional: true, max: 200 }),
  optionalText("motto", 300),
  optionalText("address", 200),
  optionalText("location", 200),
  optionalText("district", 200),
  optionalText("region", 100),
  optionalText("website", 300),
  optionalText("phonenumber", 100),
  body("email")
    .optional({ values: "undefined" })
    .custom((value) => typeof value === "string" && value.length <= 254)
    .bail()
    .custom((value) => value === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
    .withMessage("email is not a valid email address")
);

const holidayRules = ({ optional = false } = {}) =>
  validate(
    text("body", "name", { optional, max: 200 }),
    isoDate("body", "date", { optional }),
    boolean("body", "recurring", { optional: true }),
    optionalText("description", 1000)
  );

const holidayYear = validate(
  query("year")
    .optional({ values: "falsy" })
    .custom((value) => typeof value === "string" && /^\d{4}$/.test(value))
    .withMessage("year must be four digits, e.g. 2026")
);

// A signature is either empty, a small image pasted in as a data URL, or a web address.
const SIGNATURE_MAX = 600000;
const isSignature = (value) =>
  typeof value === "string" &&
  value.length <= SIGNATURE_MAX &&
  (value === "" ||
    /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(value) ||
    /^https?:\/\/\S+$/.test(value));

const REPORT_TEMPLATES = ["template1", "template2"];
const REPORT_DIMENSIONS = ["A4", "A3", "Letter"];

/**
 * `PATCH /terms`: `type` says which section is being saved, and only that section is
 * checked and kept (extra keys are dropped), so nothing else can be stored in it.
 */
const termSettings = (req, res, next) => {
  const { type } = req.body || {};
  const fail = (message) => next(new ValidationError(message));
  const plain = (value) => value && typeof value === "object" && !Array.isArray(value);

  if (type === "headmaster") {
    const { name, phone, signature = "" } = req.body.headmaster || {};
    if (!plain(req.body.headmaster)) return fail("headmaster details are required");
    if (typeof name !== "string" || !name.trim() || name.length > 100) {
      return fail("headmaster name must be text of 1 to 100 characters");
    }
    if (typeof phone !== "string" || !/^\+?[0-9()\s-]{7,20}$/.test(phone)) {
      return fail("headmaster phone is not a valid phone number");
    }
    if (!isSignature(signature)) {
      return fail("signature must be a png, jpeg or webp image (under about 450 KB) or a web address");
    }
    req.body = { termId: req.body.termId, type, headmaster: { name: name.trim(), phone, signature } };
    return next();
  }

  if (type === "report") {
    const { template, dimension } = req.body.report || {};
    if (!REPORT_TEMPLATES.includes(template)) {
      return fail(`template must be one of: ${REPORT_TEMPLATES.join(", ")}`);
    }
    if (!REPORT_DIMENSIONS.includes(dimension)) {
      return fail(`dimension must be one of: ${REPORT_DIMENSIONS.join(", ")}`);
    }
    req.body = { termId: req.body.termId, type, report: { template, dimension } };
    return next();
  }

  return fail("type must be one of: headmaster, report");
};

module.exports = {
  schoolRules,
  holidayRules,
  holidayYear,
  termSettings,
  isSignature,
  REPORT_TEMPLATES,
  REPORT_DIMENSIONS,
};
