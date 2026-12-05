

## 5ah. Remaining Formik screens (2026-12-02)

See row U5v in `ui-refactor-plan.md`. Client only, branch `ui/u5v-remaining-formik`. No Formik import is left in either app (guarded by `noFormik.test.js`). Real bugs found while moving the forms: *Edit my account* sent the whole sign-in token with every save; the grade forms allowed overlapping mark ranges and Edit merged rows that shared a remark (dropping grades); bulk photo uploads built no request. Open: `npm uninstall formik` after a good build. Written, not run. Next: transfers/promotion, student list paging, then U6.


## 5ai. Student API errors (2026-12-03)

See row U6a in `ui-refactor-plan.md`. Student app only, branch `ui/u6a-student-api`. Ten API modules returned the server's error as data; they now throw, and the screens that depended on fake defaults (fees showing GHS 0, empty event lists, zero scores) show a retry message instead. Open: the attendance dashboard is still hard-coded; the rest of U6 (mobile-first, MUI 7, `moment`). Written, not run.

## 5aj. Student attendance dashboard (2026-12-04)

See row U6b in `ui-refactor-plan.md`. Student app only, branch `ui/u6b-attendance-dashboard`. The dashboard showed invented figures and ignored the loaded record; it now computes the student's real rate, months and absences. Open: the History tab is a placeholder; rest of U6. Written, not run.

## 5ao. Absence reasons: a fixed list (2026-12-05)

See row U6g in `ui-refactor-plan.md`. Branch `ui/u6g-absence-reasons`. Reason code plus note per absence, validated by the server, a dropdown on the teacher screen, shown to students. Open: the wording of the list; an absences-by-reason report. Server rules run in Node; tests not run.
