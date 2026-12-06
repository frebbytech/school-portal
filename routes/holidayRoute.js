const express = require("express");
const router = express.Router();
const { holidayRules, holidayYear } = require("../common/settingsRules");
const Holiday = require("../models/holidayModel");
const asyncHandler = require("express-async-handler");
const { isValidObjectId } = require("mongoose");
const {
  requireMember,
  requireRoleEnforced,
  getPrincipal,
  pickFields,
} = require("../middlewares/authorize");

const adminOnly = requireRoleEnforced("administrator");
const HOLIDAY_FIELDS = ["name", "date", "recurring", "description"];

// Get all holidays
router.get(
  "/",
  requireMember,
  holidayYear,
  asyncHandler(async (req, res) => {
    // `?year=2026` limits the list to that calendar year (UTC); without it, all holidays.
    const year = req.query?.year || "";
    const query = { school: getPrincipal(req).schoolId };

    if (year) {
      query.date = {
        $gte: new Date(`${year}-01-01T00:00:00.000Z`),
        $lte: new Date(`${year}-12-31T23:59:59.999Z`),
      };
    }

    const holidays = await Holiday.find(query).sort({ date: 1 });

    res.json(holidays);
  })
);

// Get single holiday
router.get(
  "/:id",
  requireMember,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const holiday = isValidObjectId(id)
      ? await Holiday.findOne({ _id: id, school: getPrincipal(req).schoolId })
      : null;
    if (!holiday) {
      return res.status(404).json({ message: "Holiday not found" });
    }
    res.json(holiday);
  })
);

// Create holiday
router.post(
  "/",
  adminOnly,
  holidayRules(),
  asyncHandler(async (req, res) => {
    const holiday = new Holiday({
      school: getPrincipal(req).schoolId,
      name: req.body.name,
      date: req.body.date,
      recurring: req.body.recurring || false,
      description: req.body.description,
    });

    try {
      const newHoliday = await holiday.save();
      res.status(201).json(newHoliday);
    } catch (err) {
      res.status(400).json({ message: err.message });
    }
  })
);

// Update holiday
router.put(
  "/",
  adminOnly,
  holidayRules({ optional: true }),
  asyncHandler(async (req, res) => {
    const { _id } = req.body || {};
    const holiday = isValidObjectId(_id)
      ? await Holiday.findOneAndUpdate(
          { _id, school: getPrincipal(req).schoolId },
          { $set: pickFields(req.body, HOLIDAY_FIELDS) },
          { new: true, runValidators: true }
        )
      : null;

    if (!holiday) {
      return res.status(404).json({ message: "Holiday not found" });
    }

    res.json(holiday);
  })
);

/**
 * @route DELETE /:id
 * @group Holidays - Operations about holidays
 * @param {string} id.path.required - The ID of the holiday to delete
 * @returns {object} 200 - An object containing a success message
 * @returns {object} 404 - An object containing an error message if the holiday is not found
 * @returns {object} 500 - An object containing an error message if there is a server error
 * @example { "message": "Holiday deleted" }
 * @example { "message": "Holiday not found" }
 * @example { "message": "Internal server error" }
 *
 * @description Deletes a holiday from the database based on the provided ID.
 * If the holiday is successfully deleted, a success message is returned.
 * If the holiday is not found, a 404 error is returned.
 * In case of a server error, a 500 error is returned with the error message.
 */
router.delete(
  "/:id",
  adminOnly,
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const holiday = isValidObjectId(id)
      ? await Holiday.findOneAndDelete({ _id: id, school: getPrincipal(req).schoolId })
      : null;
    if (!holiday) {
      return res.status(404).json({ message: "Holiday not found" });
    }
    res.json({ message: "Holiday deleted" });
  })
);

module.exports = router;
