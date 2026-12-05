const fs = require("fs");
const path = require("path");
const { ABSENCE_REASONS, normalizeReason } = require("../../common/attendanceReasons");

const codesIn = (file) => {
  const text = fs.readFileSync(path.join(__dirname, "../../", file), "utf8");
  return [...text.matchAll(/code:\s*"([a-z]+)"/g)].map((m) => m[1]);
};

describe("absence reasons", () => {
  it("the admin and student apps list the same reasons as the server, in the same order", () => {
    const server = ABSENCE_REASONS.map((r) => r.code);
    expect(codesIn("client/src/lib/absenceReasons.js")).toEqual(server);
    expect(codesIn("student/src/lib/absenceReasons.js")).toEqual(server);
  });

  it("applies the rules", () => {
    expect(normalizeReason({ status: "Present", reasonCode: "sick", reason: "x" })).toEqual({ reasonCode: "", reason: "" });
    expect(normalizeReason({ status: "Absent", reasonCode: "travel", reason: " Accra " })).toEqual({ reasonCode: "travel", reason: "Accra" });
    expect(normalizeReason({ status: "Absent", reasonCode: "other", reason: "" })).toBeNull();
    expect(normalizeReason({ status: "Absent", reasonCode: "nope" })).toBeNull();
    expect(normalizeReason({ status: "Absent", reason: "Old text" })).toEqual({ reasonCode: "other", reason: "Old text" });
    expect(normalizeReason({ status: "Absent" })).toEqual({ reasonCode: "", reason: "" });
  });
});
