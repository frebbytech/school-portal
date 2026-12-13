// Ending a student's sessions from the server.
//
// A sign-in is a pair of signed tokens (a 15-minute access token and a refresh cookie that lasts
// days). Nothing is stored per device, so there is no list of devices to pick from. What the
// server CAN do is remember a cut-off time per student: every token issued before it is refused,
// on the next request and when it tries to renew. That signs the student out on every device at
// once, and a sign-in made after the cut-off works normally.
const { isValidObjectId } = require("mongoose");
const StudentAuth = require("../models/studentAuthModel");

// iat is in whole seconds, so a token issued in the same second as the cut-off is kept: a
// student who signs in straight after being signed out must not be refused.
const issuedBeforeCutoff = (validFrom, iat) => {
  if (!validFrom) return false;
  if (typeof iat !== "number") return true; // cannot prove it is newer
  return iat < Math.floor(new Date(validFrom).getTime() / 1000);
};

/** True when this student token (access or refresh payload) was ended by an administrator. */
async function studentSessionEnded(payload) {
  const id = payload?.id || payload?._id;
  if (!id || !isValidObjectId(id)) return false;
  const account = await StudentAuth.findById(id).select("sessionsValidFrom").lean();
  return issuedBeforeCutoff(account?.sessionsValidFrom, payload.iat);
}

module.exports = { studentSessionEnded, issuedBeforeCutoff };
