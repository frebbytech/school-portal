// Most files the two apps had in common now live in shared/ (see tests/unit/sharedFolder.test.js).
// The few below could not move: two are CSS, and four import something that exists only in their
// own app. They are still identical copies. This test keeps those copies from drifting apart by accident.
//
// If it fails, you changed one copy of a shared file:
//   - change the same file in the other app too (the usual fix), or
//   - if the two apps should now differ on purpose, remove the file from SHARED below and add it
//     to DIFFERENT_ON_PURPOSE with a one-line reason.
// Line endings are ignored, so a Windows checkout does not trip it.

const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..", "..");
const read = (app, file) => fs.readFileSync(path.join(root, app, "src", file), "utf8").replace(/\r\n/g, "\n");

const SHARED = [
  "theme/Calendar.css",
  "theme/react-datetime.css",
  "theme/overrides/index.js",
  "components/hooks/useGlobalAlertSuccess.jsx",
  "components/list/ExamsScoreItem.jsx",
  "components/skeleton/DataSkeleton.jsx",
  "components/inputs/StudentInput.jsx",
];

// Same name in both apps, different on purpose. Listed so nobody "fixes" them by copying.
const DIFFERENT_ON_PURPOSE = {
  "theme/index.jsx": "the MUI 6 (admin) and MUI 7 (student) theme set-up differs",
  "theme/globalStyles.jsx": "global styles differ between the two apps",
  "theme/typography.js": "type scale differs between the two apps",
  "theme/overrides/Button.js": "button styling differs between the two apps",
  "theme/overrides/Input.js": "the admin app hides number-input spinners",
};

describe("files shared by the admin and student apps", () => {
  it.each(SHARED)("%s is identical in client/ and student/", (file) => {
    expect(fs.existsSync(path.join(root, "client", "src", file))).toBe(true);
    expect(fs.existsSync(path.join(root, "student", "src", file))).toBe(true);
    expect(read("student", file)).toBe(read("client", file));
  });

  it("does not list a file as both shared and different on purpose", () => {
    for (const file of Object.keys(DIFFERENT_ON_PURPOSE)) expect(SHARED).not.toContain(file);
  });

  it("only lists a file as different on purpose while it really differs", () => {
    for (const file of Object.keys(DIFFERENT_ON_PURPOSE)) {
      expect(read("student", file)).not.toBe(read("client", file));
    }
  });
});
