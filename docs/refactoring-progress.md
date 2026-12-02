

## 5ah. Remaining Formik screens (2026-12-02)

See row U5v in `ui-refactor-plan.md`. Client only, branch `ui/u5v-remaining-formik`. No Formik import is left in either app (guarded by `noFormik.test.js`). Real bugs found while moving the forms: *Edit my account* sent the whole sign-in token with every save; the grade forms allowed overlapping mark ranges and Edit merged rows that shared a remark (dropping grades); bulk photo uploads built no request. Open: `npm uninstall formik` after a good build. Written, not run. Next: transfers/promotion, student list paging, then U6.
