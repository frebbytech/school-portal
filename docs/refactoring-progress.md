# Refactoring Progress and Phased Plan — School Portal Backend

**Last updated:** 2026-10-11 · **Overall status:** Phase One (audit) complete. **Plan and stage order approved by the owner on 2026-10-12.** Implementation has not started; it is blocked on the items in §5a.

Companion documents: `docs/backend-audit.md` (findings, IDs referenced below) and `docs/backend-architecture.md` (target design, open questions).

## 1. Progress tracker

| Stage | Name | Status |
|---|---|---|
| 0 | Operational actions and read-only data audit | **Rotation done (owner confirmed 2026-10-25).** Read-only data audit still to do |
| 1 | Test harness and characterization tests | **Done, owner ran tests: passed** (2026-10-13). Characterization tests of *current* behaviour are not written yet |
| 2 | Close the critical unauthenticated holes | **Done, owner ran tests: passed.** C-1, C-2, C-3, C-4, H-10. Deferred: H-3 (needs student-app check) |
| 3 | Foundation: bootstrap, config, errors, logging, mail/upload fixes | **Done — owner ran full suite: 53 tests pass** (2026-10-13), branch `refactor/stage-3-foundation` (see §5c) |
| 4 | Authentication, authorization, tenant isolation | **In progress.** 4a (guards, users router, H-1, H-2): done, owner ran tests, passed. 4b (schools, messages, fees, current-fees): done, owner ran tests, passed. 4c (students, examinations, attendance, teacher scope): done, owner ran tests: all pass (see §5f). 4d (teachers, terms, levels, courses, subjects, grades, sessions, departments, houses, parents, events, announcements, holidays, notes, notifications): written on branch `refactor/stage-4d-remaining-routers`, NOT run (see §5g). 4e (platform role, school creation, payments admin-only, H-3 exposures): on branch `refactor/stage-4e-platform-role-and-exposures` (stacked on 4d), NOT run (see §5h) |
| 5 | Validation, mass-assignment allow-lists, response adapter | Written on branch `refactor/stage-5-validation` (stacked on 4e), NOT run (see §5i). Mass-assignment allow-lists were done route by route in 4a–4e |
| 6 | Users, schools, academic sessions/terms, levels | Written on branch `refactor/stage-6-term-lifecycle` (stacked on the data-audit branch), NOT run (see §5k). The unique-index part waits for the data audit |
| 7 | Students, parents, teachers | Not started |
| 8 | Fees and payments | Not started |
| 9 | Examinations, grading, report publishing; attendance | Not started |
| 10 | Communications, performance, cleanup | Not started |

**Tests executed so far:** none — the repository has no tests, and Phase One was read-only. A scratch attempt to verify two Mongoose behaviours failed because the npm registry was unreachable from the audit sandbox (audit finding M-11 and M-3 remain *Potential*).
**Files changed in the application:** none. Files added in Phase One: `docs/backend-audit.md`, `docs/backend-architecture.md`, `docs/refactoring-progress.md`.

## 2. Ground rules for every stage

- One reviewable change set per module/stage; each stage lists its own rollback.
- Characterization tests **before** changing behaviour; contract tests assert legacy response shapes (audit §13) unchanged.
- Run tests, lint, and a startup smoke test after each meaningful change; report actual results, never assumed ones.
- No schema/index change without a documented migration (`docs/deployment-and-migration.md`), a pre-migration backup, and a non-production rehearsal. **No destructive migration and nothing against production without explicit approval.**
- No commits, pushes, or history rewrites unless asked.
- Frontend code is not modified; if a contract must change, it is listed with a coordinated-release plan first.

## 3. Recommended implementation sequence

Ordered by risk-reduction per unit of effort, deliberately **diverging from CLAUDE.md §5's default order**: the security fixes in Stages 2 and 4 move ahead of "application bootstrap" because the audit found live, remotely exploitable holes (C-1…C-6) that do not depend on the restructuring.

### Stage 0 — Operational actions and data audit *(owner + read-only script; no app code)*

| Item | Detail |
|---|---|
| Rotate secrets | Rotate the MongoDB Atlas database user password that is committed in `db/DBConnection.js` (C-1); rotate `JWT_SECRET`, `JWT_REFRESH_SECRET`, `REFRESH_TOKEN_SECRET`, `SESSION_SECRET`, `TOKEN`, SMTP and SMS credentials as a precaution; change the admin password if it matches any leaked value (C-1, C-3). Rotating JWT secrets signs everyone out — schedule accordingly. |
| Confirm environment | Confirm which env vars are actually set in production; whether Atlas is a replica set (transactions); whether a staging DB exists. |
| Read-only data audit | A script (to be reviewed before running) that reports: duplicate `Examination`/`CurrentFee`/`Attendance` keys (D-2), orphaned Student/StudentAuth/Level/Examination/CurrentFee/Parent rows (H-6), records referencing other schools' levels/terms (C-6), payments with non-numeric or float-fraction amounts (D-7), terms with more than one `status: "current"` (H-13). **Reads only.** |
| Acceptance | Credentials rotated; findings of the data audit reviewed with the owner; migration plan adjusted to real data. |
| Rollback | n/a (no changes to the application). |

### Stage 1 — Test harness and characterization tests

- **Needs approval:** adding dev dependencies (e.g. a test runner, `supertest`, an in-memory MongoDB) and `test`/`lint` scripts — CLAUDE.md forbids dependency changes without approval, and Phase One was read-only.
- Split `server.js` into `app.js` (no `listen`) + `server.js` so the app is testable — behaviour-preserving.
- Contract/characterization tests for: staff and student auth; role × endpoint access matrix (documenting today's *permissive* behaviour so changes are deliberate); fees (balance, arrears, payment append); exams (score merge, totals, grades, positions); attendance; term lifecycle; student create/transfer/disable/delete; cross-school access.
- **Acceptance:** `npm test` runs green against the *current* behaviour (known bugs are encoded as expected-failing tests tagged with their finding id); lint script runs.
- **Rollback:** tests and the `app.js` split are additive.

### Stage 2 — Close the critical unauthenticated holes *(small, frontend-neutral)*

| Finding | Change | Frontend impact |
|---|---|---|
| C-1 | `db/DBConnection.js` reads `MONGO_URL` from env and fails fast if missing; no credential literal in source | none (after env is set in Render) |
| C-2 | `DELETE /users/:id`: require auth + administrator + same-school | none (admin client already sends its token) |
| C-3 | Remove `GET /users/admin/add/:token`; provide a CLI seed script instead | none (not called by any client) |
| C-4 | Student reset: bind `reset-password` to a verified single-use token; CSPRNG; uniform responses; rate limit | request bodies may need a `code` field the UI already collects in `confirm-reset-code` — **verify the student UI passes it, else coordinate** |
| H-3 | Stop serving `/reports`, `/images` and `/views` publicly; authenticate `GET /student-auth/:id` | verify the student app's use of `GET /student-auth/:id` first |
| H-10 | Fix CORS default origins (no trailing slash) / require `CORS_WHITELIST` | none |

- **Acceptance:** each fix has a test that fails before and passes after; no other route changes; manual smoke of both login flows.
- **Rollback:** each item is an independent revert.

### Stage 3 — Foundation

- Config module with startup validation + `.env.example` (documentation only; no real values); error classes + single error handler (preserving current response bodies); structured logger with redaction; replace `process.exit` on `unhandledRejection` with logging + graceful handling (H-4); single mail service with TLS verification (H-8) — **needs a test against the real SMTP host** because enabling verification can break a misconfigured provider; fix `config/uploadFile.js` and the missing import in `teacherRoute.js` (H-7); upload size/type limits; request ids; global rate limit with strict auth/messaging limits.
- **Acceptance:** app boots only with valid config; no `console.*` in production paths; upload and mail paths covered by adapter tests with stubs (no real messages sent in tests).

### Stage 4 — Authentication, authorization, tenant isolation *(highest-value structural change)*

- `authenticate`/`authorize`/`tenant` middleware and the declarative policy table (architecture §5).
- Student-portal allow-list and own-record rule (audit §13.2); teacher scope (**after owner confirms the rule**, open question 2).
- Fix H-1 (honour `active` on refresh/login for staff and students), H-2 (cookie clearing).
- Close C-5/C-6 per router in this order: users → schools → messages (cross-school broadcast) → fees → students → examinations → attendance → terms/levels → the rest.
- **Acceptance:** an access-matrix test proves every endpoint rejects unauthenticated, wrong-role, and cross-school callers; student app smoke test passes with the allow-list; admin client smoke test passes.
- **Rollback:** feature flag `ENFORCE_AUTHZ` (default on in tests, staged rollout in production) so enforcement can be disabled without a redeploy if a legitimate flow is blocked.

### Stage 5 — Validation, allow-lists, response adapter

- `express-validator` schemas (already a dependency) for params/query/body of every mutating endpoint; explicit field allow-lists replace `...req.body` / `$set: {...rest}` (C-5, C-6); ObjectId validation; pagination helper (opt-in).
- Response adapter preserving legacy bodies; "legacy quirks" table checked in.
- **Acceptance:** malformed/unexpected input yields consistent 400s without changing success responses; mass-assignment tests pass.

### Stage 6 — Users, schools, academic sessions/terms, levels

- Move to `modules/…`; atomic term lifecycle with legal status transitions and a single *current* term per school (H-13); tenant-scope Grade lookups; fix `sessionRoute` (H-11); fix `/terms/sessions` typo; `levels/generate`, `assign-teacher`, `delete/many` (M-3) *after* characterization tests reveal actual behaviour; non-blocking teacher notification email (M-4).
- **Migrations:** term index definition (D-6) — inspect live indexes first.
- **Acceptance:** term create/archive flows tested incl. failure mid-way (no partial data); frontends' `terms`/`levels/session` shapes unchanged.

### Stage 7 — Students, parents, teachers

- Transactional student creation (H-6); safe transfer between levels (remove from old, add to new, `$addToSet`); soft-delete/deactivate preserving history (**decision needed**, open question 6); stop default passwords equal to phone/index number or force change on first login (**product decision**); fix bulk import and bulk-profile endpoints (H-7); remove mass assignment on `PUT /students|/teachers`.
- **Migrations:** optional per-school uniqueness (D-3/D-4, **only if multi-school reuse is intended**).
- **Acceptance:** failure-injection tests show no orphans; duplicate index/number handling matches today's messages (`"Index Number already exist!"`).

### Stage 8 — Fees and payments

- Server-side balance/arrears computation; fix previous-arrears and term-less fee lookup (H-12); payment idempotency key; append-only ledger records with actor and timestamp; void instead of delete; integer minor units (dual-write transition); transactions; fee-schedule validation.
- **Migrations:** add ledger fields; backfill from `payment[]`; verify totals per student/term before switching reads.
- **Acceptance:** replaying the same payment request does not double-credit; totals before/after migration match to the pesewa for a representative dataset; response shapes of `current-fees/current/:id`, `/summary`, `/student` unchanged.

### Stage 9 — Examinations, report publishing, attendance

- Server-computed totals with bounds checked against the term's score preference; per-score validation; atomic per-subject updates (no whole-array read-modify-write); stop overwriting saved comments on score save (H-5b); correct position computation in bulk publish (H-5a); remove the I/O virtual (P-1) in favour of a service function with one grade-scale lookup; publish/lock state and audit history (**needs rules from owner**, open question 3); report ids from `_id`, PDFs outside public static paths, pooled/closed browser, awaited and error-reporting mail/SMS (H-4, H-9); attendance scoping, unique key, no create-on-read side effect *behind a compatibility flag* (the admin UI may rely on it), single upsert key (H-14).
- **Migrations:** add `school` to `Examination`/`Attendance`; unique indexes after duplicate cleanup.
- **Acceptance:** grading/ranking unit tests derived from today's outputs; concurrent-save test shows no lost updates; publish run reports per-recipient failures.

### Stage 10 — Communications, performance, cleanup

- Tenant-scoped messaging; chunked sends; notification/note ownership (M-8).
- Profile before optimising (P-1…P-9): add indexes backed by observed queries; replace N+1s; aggregate in the database; paginate heavy lists with legacy defaults.
- Remove dead code and unused dependencies (`db/knex.js`, empty `controllers/`, unused packages) — **after** confirming no consumers; decide the fate of mismatched/dead endpoints with the owner (audit §13.3).
- Final docs: `docs/api-reference.md`, `docs/database.md`, `docs/deployment-and-migration.md`.

## 4. Definition of done (per module, from CLAUDE.md §19)

Responsibilities clear · business rules preserved and enforced · authn/authz applied · validation comprehensive · errors consistent · DB integrity preserved · API behaviour compatible or documented · important paths tested · tests and static checks pass · no known new vulnerabilities · docs match the implementation · migration/rollback understood.

## 5. Decisions and approvals needed before Stage 1 begins

1. Approve the plan and the stage order (including moving security ahead of bootstrap).
2. Confirm the secret rotation (Stage 0) is done or scheduled.
3. Approve adding dev dependencies and scripts for tests/lint (Stage 1).
4. Answer the architecture open questions (multi-school, teacher scope, publication rules, score/fee semantics, student deletion, default passwords, deployment topology, history rewrite).

## 5a. Owner decisions (2026-10-12) and remaining blockers

**Decided**

| Topic | Decision | Effect on the plan |
|---|---|---|
| Plan and stage order | Approved (security fixes ahead of bootstrap) | Stages 0-10 as written |
| Teacher scope | Teachers are limited to **their own levels and courses** for results and attendance | Stage 4/9 policy: teacher may write scores/attendance only for levels where `Level.teacher` is them or courses (`Course`) assign them; admins unrestricted |
| Tenancy | **Multi-school** system | Tenant isolation is mandatory everywhere (Stage 4); no single-school shortcuts such as `School.findOne()` |
| Student removal | **Never delete; deactivate** | Stage 7: legacy `DELETE /students?id=` becomes deactivation (history preserved); hard delete removed. Whether to add the admin client's currently-404 `DELETE /students/:id` as an alias for deactivation is to be confirmed |
| Extra instructions | `instructions.md` received and adopted as additional guidance | Adopted: `<module>.routes/controller/service/validation.js` naming, Mongoose sanitisation/`lean()`/index rules, transactions only after confirming a replica set, post-commit side effects, idempotent batched migrations, tests on a dedicated DB with test doubles for email/SMS/payments. No conflict with the approved sequence |

**Still needed before implementation starts**

1. **Confirmation that the leaked MongoDB credential and other secrets have been rotated (Stage 0).** Until then the production database is exposed regardless of any code change.
2. **Approval to add test tooling.** The registry was unreachable from my sandbox, so I also need to know where tests can run (your machine, CI, or a sandbox with npm access). Without installed dependencies I cannot run the app or any tests, so I will not claim any change works.
3. **Where changes should land.** The repository clone here is read-only; I cannot push. Choose: I produce patches/branches you apply, or you attach push access to the repository.
4. **Index-number and username uniqueness (D-3/D-4):** may two schools reuse the same student index number or username? (Today they cannot.)
5. Answers still open from the architecture document: result-publication/lock rules, score and fee semantics, default student passwords, deployment topology (replica set? staging DB?), and whether Git history may be rewritten after rotation.

## 5b. Stage 1-2 patches (prepared 2026-10-12)

Delivered as patch files (apply in order with `git apply`; the owner commits manually):

1. `0001-test-harness-and-app-server-split.patch`
2. `0002-close-critical-security-holes.patch`

**Verification actually performed:** both patches apply cleanly, in order, to a pristine export of commit `eee141f`; every changed or new JavaScript file passes `node --check`. **Not performed:** `npm install`, any test run, starting the app. The sandbox's egress policy returns 403 for `registry.npmjs.org`, so no dependency could be installed. **The tests are written but have never been run; they may need small fixes.**

**What changed**

| Finding | Change | Compatibility |
|---|---|---|
| (Stage 1) | `server.js` split into `app.js` (builds the Express app) and `server.js` (connects + listens). Logic unchanged. Dev deps added: `jest`, `supertest`, `mongodb-memory-server`; scripts `test`, `test:watch`; `jest.config.js`; `tests/setup/*`, `tests/helpers.js` | none for clients. `package-lock.json` must be regenerated with `npm install` |
| C-1 | `db/DBConnection.js` reads `MONGO_URL` (required in production, app throws without it) / `MONGO_URL_LOCAL`; no credential in source. `.env.example` added (placeholders only) | **Production must have `MONGO_URL` set before deploying**, or the app will not start |
| C-2 | `DELETE /users/:id` now requires a valid token, role `administrator`, and the target user in the caller's school (new `middlewares/authorize.js`: `requireRole`, `isSameSchool`). Same success/ID-format messages; new `403` for forbidden/other-school | admin client already sends its token; no UI change |
| C-3 | `GET /users/admin/add/:token` removed. `scripts/create-admin.js` added (reads `ADMIN_*` env vars, hashes password, requires an existing school code) | no client called the route. `TOKEN` env var is no longer used |
| C-4 | Student reset: code from `crypto.randomInt`, stored hashed; `confirm-reset-code` marks the request verified; `reset-password` now requires a verified, unexpired request (single use); 5 wrong guesses invalidate the code; per-IP rate limit (default 10/15 min, `RESET_RATE_LIMIT_MAX`); new passwords must be ≥ 6 chars (the student UI already enforces this). New optional fields `resetVerified`, `resetAttempts` on `StudentAuth` (no migration needed) | request/response shapes unchanged; the UI's existing request → confirm → reset sequence works. A code requested before deploy (stored in plain text) will fail once; the student requests a new one |
| H-10 | CORS origins normalised (trailing slashes/whitespace ignored) | fixes rejected frontends when `CORS_WHITELIST` is unset |

**To run the tests (on a machine with npm access):** `npm install`, then `npm test`. `mongodb-memory-server` downloads a MongoDB binary on first run. Report any failure to me and I will fix it before Stage 3.

**Known issues noticed but not changed in these patches:** `server.js` calls `db.closeConnection()`, which is not a Mongoose method (graceful shutdown would throw); `GET /student-auth/:id` is still unauthenticated (H-3); user-existence disclosure on reset request (404) kept for compatibility; student logout still does not clear the refresh cookie (H-2, Stage 4).

## 5c. Stage 3 — foundation (prepared 2026-10-13)

Branch `refactor/stage-3-foundation` (from the pushed Stage 1-2 branch). Not committed. Delivered as `0003-foundation.patch`.

**Verification actually performed:** every changed/new JS file passes `node --check`. The four unit suites (`tests/unit/*`: env 10, logger 6, errorHandler 11, upload/`detectImageType` 2 = 29 tests) were executed here with a minimal jest-compatible shim (multer stubbed for the upload suite, since npm is unreachable). All passed. **Not performed:** real `jest` run, `tests/request-id-and-errors.test.js`, `tests/student-login-limit.test.js`, the Stage 1-2 suites against these changes, starting the app, real SMTP or Firebase calls. **Run `npm test` and report failures.**

| Finding | Change | Compatibility / action |
|---|---|---|
| H-4 | `unhandledRejection` is logged, no longer exits; `uncaughtException` logs and exits 1 | none |
| (bootstrap) | `config/env.js` validates env at startup; production refuses to start without `MONGO_URL`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `REFRESH_TOKEN_SECRET`, `SESSION_SECRET`; warns on weak/duplicate secrets (never prints values). Graceful shutdown in `server.js` (the earlier `db.closeConnection()` bug is gone) | **Production must have all five set** |
| logging | `common/logger.js` JSON logger with redaction; `X-Request-Id` on every response | none |
| errors | `common/errors.js` + `middlewares/errorHandler.js`: same body `{status, statusCode, message}`, plus optional `code`/`requestId`; duplicate key -> 409, validation/cast -> 400; 5xx messages hidden in production | clients that matched on 500 for duplicate keys will now see 409 |
| H-7 | `config/uploadFile.js` fixed (missing `axios` import, undefined variable in multi-upload, temp files always removed, failures throw 502); missing import in `teacherRoute.js` | none |
| uploads | `middlewares/upload.js`: random filenames, jpeg/png/webp only, size limit (`UPLOAD_MAX_MB`, default 5), magic-byte check, max 20 files | **Behaviour change:** other file types or oversize files are now rejected with 400 |
| H-8 | `config/mail/transport.js`: shared transport, TLS verification on by default (`MAIL_TLS_REJECT_UNAUTHORIZED=false` opts out, logs a warning), timeouts, no per-send `verify()` | **Test against the real SMTP host before production**; if the provider has a bad certificate, set the opt-out temporarily |
| rate limits | student login (`STUDENT_LOGIN_RATE_LIMIT_MAX`, default 10 per 15 min per IP+id, successes not counted), messaging (`MESSAGE_RATE_LIMIT_MAX`, default 60 per 15 min), optional global (`RATE_LIMIT_MAX`, off by default) | 429 on excess |

**Deferred, noticed:** `message` routes still say "delivered" when a send fails (Stage 10); staff login limiter counts successful logins and may lock out schools behind one IP (Stage 4); `GET /student-auth/:id` still unauthenticated (H-3); student logout cookie mismatch (H-2); unused `config/mail/mail.js`, `sendEmail.js` (Stage 10). Audit note M-4 was inaccurate: `mailer.sendMail` swallowed errors.

## 5d. Stage 4a — guards and users router (prepared 2026-10-13)

Branch `refactor/stage-4a-users-authz` (from the Stage 3 branch). **Nothing here has been executed**: only `node --check`. Run `npm test`; new suite is `tests/users.authz.test.js`.

**Shared guards** (`middlewares/authorize.js`): `getPrincipal` (a token without `role` is a student), `requireStaff` (administrator/teacher only), `requireRoleEnforced`, `isSelf`, `pickFields`. `ENFORCE_AUTHZ=false` turns the *role* guards into no-ops (temporary rollback). School-scope checks and field allow-lists inside handlers are always on, as are the Stage 2 guards.

| Finding | Route | Change | Compatibility |
|---|---|---|---|
| C-5/C-6 | `GET /users`, `GET /users/:id` | staff only; `:id` must be in the caller's school (else 404; unknown id was a 500) | student app does not call these |
| C-5 | `POST /users` | administrator only; field allow-list; school from token; role must be administrator/teacher; password ≥ 6 | clients sending other roles or short passwords now get 400 |
| C-5 | `PUT /users`, `PATCH /users` | self -> profile fields only; administrator of same school -> plus role/permissions/active; others 403/404; `school` never changeable; PATCH now hashes `password` | the admin UI editing another user must be an administrator |
| C-5 | `PUT /users/profile` | self or same-school administrator | |
| C-5 | `PUT /users/reset` | caller's own id only (it needs the old password) | |
| C-5 | `PUT /users/reset-password`, `PATCH /users/admin/reset-password`, `PUT /users/account` | administrator of the same school | teachers (even with the "Users" permission) lose access — **owner confirmed 2026-10-13: only administrators manage users** |
| C-5 | `PUT /users/school` | administrator; always the caller's own school; descriptive fields only (not `code`, `unique`, `permissions`); **no upsert** (cannot create schools) | |
| H-1 | `POST /users/verify`, `POST /student-auth/refresh`, `/login` | disabled staff and deactivated students cannot renew or sign in (student login: 403 with a message) | access tokens already issued stay valid until expiry (<= 1 h staff, 15 min student) |
| H-2 | `POST /student-auth/logout` | clears `refresh_token` (the name was wrong) with the attributes it was set with | |

**Not covered by tests:** student deactivation on login/refresh (needs a full Student fixture). **Still open:** `GET /users/school` returns the first school to anyone (no auth, wrong for multi-school); other routers (schools, messages, fees, students, examinations, attendance, terms/levels, rest) are Stage 4b onward, and the student allow-list will be applied there.

## 5e. Stage 4b — schools, messages, fees (prepared 2026-10-13)

Branch `refactor/stage-4b-schools-messages-fees` (from 4a). **Not executed** (only `node --check`). New suite: `tests/schools-messages-fees.authz.test.js` (uses minimal records saved without validation, and mocked SMS/email, so nothing is sent).

New helper `middlewares/tenant.js` (`studentInSchool`, `termInSchool`, `levelInSchool`) derives ownership for models with no `school` field (CurrentFee: audit D-1), without a migration.

| Finding | Route | Change | Compatibility |
|---|---|---|---|
| C-6 | `GET /schools` | staff only; returns only the caller's own school (still an array) | admin client sees one school |
| C-6 | `POST /schools` | administrator only; field allow-list; `permissions` (purchased modules) cannot be chosen | **open question:** there is no platform-level role, so any school administrator can still create a school |
| C-5 | `PUT /schools`, `PUT /schools/badge` | administrator only; always the caller's own school (a foreign `_id` -> 403); descriptive fields only; badge route no longer upserts | `code` in the badge request body is ignored |
| C-6 | `DELETE /schools/:id` | always 403 (no cascade; no client calls it) | |
| — | `GET /schools/:code` | unchanged: public (login page) | still returns the full school document incl. `permissions` |
| C-6d | `POST /messages/bulk` | recipients filtered by the caller's school (was every school's contacts); administrator only | **teachers can no longer send group messages** — confirm |
| C-6e | `POST /messages/resend` | resends the *stored* message of the caller's school; posted `body`/`recipient` ignored; unknown/other-school id -> legacy 404 | the UI sends the id, so unchanged for it |
| C-6 | other `/messages` routes | staff only; delete is administrator-only and school-scoped | |
| C-6 | `/fees` | staff only; create/update/delete administrator only; every query scoped by school; the level must belong to the school; body fields allow-listed on create | |
| C-6/C-7 | `/current-fees` | all routes staff only except `GET /history?studentId=` and `GET /current/:id`, which a **student may call for their own id only**; student/term/level/record ownership checked via the school; `PUT` can only change `payment`, `fee`, `active` and cannot move a record; `DELETE` administrator only; server-set issuer fields cannot be forged (already true) | **staff of any role can still record payments and `PUT` payments** (kept so a bursar flow is not blocked) — tighten in Stage 8 (ledger) |

**Known bugs seen, not fixed here (Stage 8, H-12):** `POST /current-fees/student` crashes when it must create a missing record (`create(...).select`), previous arrears always 0, fee lookups ignore the term in some places.

## 5f. Stage 4c — students, results, attendance, teacher scope (prepared 2026-10-20)

Branch `refactor/stage-4c-students-exams-attendance` (from 4b). **Not executed** (only `node --check`). New suite: `tests/students-exams-attendance.authz.test.js` (minimal records saved without validation; the heavy report endpoints are only checked for "not 403").

**Teacher scope rule (owner decision), implemented in `middlewares/access.js`:** administrators have every level of their school; a teacher has a level when they are its class teacher (`Level.teacher`) — whole level — or teach a course in it (`Course.teacher`) — their own subjects only. Tenant checks (level/student/record belongs to the school) are always on; role and teacher-scope rules are skipped under `ENFORCE_AUTHZ=false`.

| Router | Change | Compatibility / confirm |
|---|---|---|
| students | reads: any staff of the school; **writes (create, import, edit, profile photos, disable) administrator only**; all queries scoped by school; `PUT` has no upsert and only changes personal fields (not `school`, `active`, `indexnumber`); class/term must belong to the school; imported existing ids must be in the school | teachers can no longer edit students — confirm |
| students | `DELETE /students` **deactivates** instead of deleting (same path, returns the student record) — owner decision | `PATCH /students/disable` re-enables |
| students | `GET /students/:id`: a student may read only their own record (student portal) | missing/other-school ids now 403 instead of 400 |
| attendance | every route resolved through the register's level; teachers need class/course access; `PUT` only changes `status`/`active`; `GET /attendances` lists only accessible levels | |
| attendance | `GET /attendances/level/:id` (student dashboard): school-scoped (it returned every school's registers), a student gets their own level only and **only their own entry in each register** | **UI risk:** if the student dashboard needs classmates' entries it will show fewer; `ENFORCE_AUTHZ=false` restores full registers (still school-scoped) |
| examinations | every route resolved through the record's level; a student may read only their own results (`GET /:id`, `/analytics/:id`, `/academic/:id`), never publish; teachers need class/course access; **course teachers may read/enter only their own subjects** (`/subject`, `POST /`, `/bulk`, `/update`); report cards (`/reports`, `/publish`, `?publish=`) and remarks (`PUT /comments`) need the whole level (class teacher or administrator) | **confirm** publishing/remarks by class teacher + administrator only |
| examinations | `POST /update` keeps other subjects' scores intact when a course teacher saves (the route deletes omitted scores) | |

**Verified against the client (2026-10-20):** a score's `_id` is the subject id (`client/src/pages/examination/ExamsScoreInput.jsx`: `_id: values.subject._id`, subjects from the level). The student attendance dashboard (`student/src/pages/attendance/attendance-dashboard.jsx`) calls `/attendances/level/<student id>` but does not use the response, so trimming it to the student's own entry cannot break it. The teacher UI (`client/src/pages/layouts/Root.jsx` `teacherRoutes`) uses only assigned courses (per-subject scores), the class level (scores, reports, attendance) and events, which matches the teacher scope implemented here; it uses no student, fee, message or user endpoints.

**Still open after 4c:** teachers can still read every student of their school (fees, parents) — tighten if wanted. The remaining routers are Stage 4d (§5g).

## 5g. Stage 4d — remaining routers (prepared 2026-10-25)

Branch `refactor/stage-4d-remaining-routers` (from 4c). **Not executed** (only `node --check`; the sandbox cannot install npm packages). New suite: `tests/remaining-routers.authz.test.js`. New helpers: `requireMember` (staff or student token) in `middlewares/authorize.js`; `sessionInSchool`, `subjectInSchool`, `staffInSchool`, `allInSchool` in `middlewares/tenant.js`.

**Rules applied everywhere:** every read and write is limited to the caller's school (other schools' records answer "not found"/403); every write is **administrator only** except a user's own notes and notifications; request bodies go through field allow-lists (no `school`/`createdBy`/`role` from the client, no `upsert`); referenced ids (session, term, level, subject, teacher, grade, student) must belong to the school; student tokens are accepted only where the student portal needs them.

| Router | Change | Compatibility / confirm |
|---|---|---|
| **levels** | **`POST /levels/delete/many` passed the request body to `deleteMany` as the filter; the admin client sends a bare array of term ids, so it matched and deleted EVERY level of EVERY school for any signed-in user.** Now: admin only, a list of level ids of the caller's school (bare array or `{ids}`), 404 when nothing matches | **the UI button sends term ids, so it will now report "Error removing levels" until Stage 6 reworks term/level removal; before this it wiped everything. Confirm** |
| levels | reads staff only, school-scoped; `/levels/dashboard-info` and `/levels/recent/birthday` also open to students (the only level endpoints the student portal uses); `/levels/session`, `/levels/:id` etc. no longer open to students (unused by the portal) | |
| levels | writes admin only with allow-lists and reference checks (`POST /`, `/many`, `PUT /`, `/grade`, `/subject`, `/assign-teacher`, `/unassign-teacher`, `DELETE /`, `/generate`); `POST /assign-teacher` (the teacher's own-class lookup) queried `teacher: {_id}` and populated a non-reference, so it failed; fixed, and a teacher may only ask about themselves; unassigning a level with no teacher no longer sends a notification/email to nobody | `/levels/generate` is still the old (incoherent) algorithm, only guarded; reworked in Stage 6 |
| terms | reads staff only; writes admin only; school-scoped; `PUT /` only changes core details and only replaces `exams`/`report`/`headmaster` when sent (an omitted `report` used to be overwritten with `{}`); `PATCH /:id?status=` validates the status (was storing any text and always answering success); `POST /` reuses a grade only from the same school (was global by name) | removing a term (`DELETE`, `PUT /remove`) still deletes the document only; safe archiving is Stage 6 |
| sessions | admin writes; uses the token's school (it read `req.session.user.school`); a session that still has terms cannot be deleted (409) | |
| grades, subjects, departments, houses | staff read, admin write, school-scoped; subjects have no `school` field, so ownership is derived from their term | `Grade.name` is still globally unique in the schema (two schools cannot use the same grade-system name): Stage 6 |
| courses | staff read; admin write; a teacher sees only their own `/courses/teacher` and `/courses/dashboard`; `PUT` only changes `teacher`/`active` | |
| teachers | read: staff of the school; **create/import/edit/photo/deactivate admin only** (owner decision); username unique across schools (checked globally, was per-school and ended in a database error); `PUT` has no upsert, cannot change role/password/school and cannot touch administrators | uploads run only after the admin check |
| parents | staff read, admin write, school-scoped, `DELETE` deactivates; `GET /parents` always crashed when there were parents (undefined variable); fixed | |
| events, announcements | read: staff and students of the school; write: admin; **notifications now go to the staff of the school only (they went to every user of every school)**; announcement for students/all goes to the school's students (it pushed an array in place of an id, creating ownerless notifications) | announcement notification link now URL-encodes the title |
| holidays | read: staff and students of the school; write: admin; `?year=` is still ignored (as before) | the clients call `DELETE /holidays/remove`, which has never existed; not changed here |
| notes, notifications | strictly the caller's own (list, read, edit, delete); `PUT /notifications` only changes `active`; `read-all` and `/:id/all` only for yourself | |

**Verified against the clients (2026-10-25):** the student portal uses only `/levels/dashboard-info`, `/levels/recent/birthday`, announcements, events, holidays, notes and notifications from this stage's routers (its term, subject, parent and level-list API modules are not imported by any page). The admin client's term/grade/course payloads carry the fields the allow-lists keep.

**Still open (to confirm):** any administrator can create a school (no platform role); payments by any staff role (Stage 8); `GET /users/school` and `GET /student-auth/:id` unauthenticated (H-3); static `/reports`, `/images`, `/views` public; teacher term list has a typo (`status: "curent"`) that returns nothing for teachers, left as is; "Duplicate schema index" warning and the open-handle warning after tests (cleanup in Stage 10).

## 5h. Stage 4e — platform role, payments, exposures (prepared 2026-10-25)

Branch `refactor/stage-4e-platform-role-and-exposures` (from 4d, so 4d must be merged or tested first). **Not executed** (only `node --check`). New suite: `tests/platform-and-exposure.test.js`; two existing tests updated (`tests/schools-messages-fees.authz.test.js`: school creation is now platform-only, payments need an administrator).

**Owner decisions applied (2026-10-25):** a platform-level role that alone creates schools; recording/editing payments restricted to administrators.

| Area | Change | Compatibility / confirm |
|---|---|---|
| Platform role | new role `platform_admin` (no school). Own sign-in `POST /platform/login` (username + password, no school code, 1-hour token, no refresh cookie, 5 failed attempts per username+IP per 15 min, `PLATFORM_LOGIN_RATE_LIMIT_MAX`). It cannot sign in through `/users/login`, and its token is refused by every school-level endpoint (it is not a "staff" principal). The platform guards are **not** affected by `ENFORCE_AUTHZ` | create the first one with `scripts/create-platform-admin.js` (env vars `PLATFORM_*`, password at least 12 characters) |
| Platform routes | `GET/POST /platform/schools`, `PUT /platform/schools/:id` (the only place `permissions`, i.e. purchased modules, can be set), `POST /platform/schools/:id/administrators` (creates a school's first administrator; role and school are forced) | the admin client has no screens for these yet; use the API until one is built |
| `POST /schools` | now **platform administrators only** (a school's administrator gets 403); `permissions` still ignored on this legacy path | **the admin client's "register school" action, if any, will now fail for school administrators** |
| Payments | `POST /current-fees` (record a payment) and `PUT /current-fees` (edit a fee record, which can rewrite its payments) are administrator only; teachers and students get 403 | the teacher UI uses no fee endpoint (verified in 4c) |
| H-3 | `GET /users/school` required no sign-in and returned the first school in the database; now needs a token and returns the caller's own school | no client calls it |
| H-3 | `GET /student-auth/:id` required no sign-in and returned any student's record; now needs a token, and only staff of that student's school or the student themselves can read it. It also always crashed (destructured a Mongoose document), now fixed | the student portal does not call it |
| H-3 | `GET /schools/:code` stays public (the "find your school" page) but returns only public fields (no `unique`, no timestamps) | `permissions` kept: the client may use it before sign-in |
| H-3 | `/views`, `/images`, `/reports`, `/templates` are no longer served as static files. They held report templates, temporary uploads and temporary report PDFs named after student ids. No client references them; import templates remain at the authenticated `GET /template?name=` | |

**Still open:** the term/level/student login-and-refresh code still crashes if a school has no current term (`term._id`); no screens in the admin client for platform administration; teachers can read every student of their school; "Duplicate schema index" and open-handle warnings in tests (Stage 10).

## 5i. Stage 5 — validation and request hygiene (prepared 2026-10-26)

Branch `refactor/stage-5-validation` (from 4e). **Not executed** (only `node --check` and a plain-Node check of the pure modules; the sandbox cannot install npm packages). New suite: `tests/validation.test.js`.

Mass-assignment allow-lists and id checks were delivered with each router in Stages 4a–4e, so Stage 5 adds the shared pieces that were still missing:

| Piece | What it does | Compatibility |
|---|---|---|
| `middlewares/sanitizeInput.js` (global, after body parsing) | refuses `$operator` keys (`{"username":{"$ne":""}}`, `?id[$gt]=`), `__proto__`/`constructor`/`prototype` keys and nesting deeper than 20, in the body and query string, with a 400 (`VALIDATION_ERROR`, key not echoed) | no client sends such keys; multipart bodies (file uploads) are parsed later and are not covered |
| `common/validation.js` | `validate(...)` plus checkers for ids (24-hex strings), id lists, text (type and length), email, phone, enums, booleans and dates. They only check; they never rewrite the input | |
| Applied to | `POST /users/login` (text, optional school id), `POST /messages/quick`, `/bulk`, `/resend` (type, group, text length, recipient format, id) | messages: an unknown `type`/`group` or an empty/oversized message was accepted before; phone check accepts the client's formats such as `+233(024)1234567` |
| `common/pagination.js` | opt-in `?page=&limit=` (limit capped at 200, bad values 400); same array body, total in `X-Total-Count` (also `X-Page`, `X-Page-Size`, exposed through CORS) | no change unless the client asks. Applied to notifications, messages, events, announcements, students |
| `docs/legacy-quirks.md` | the checked-in table of response behaviours to preserve | there is deliberately no runtime response adapter (see that file) |

**Not done on purpose:** per-endpoint schemas for the academic and fee routes. Those inputs are reshaped in Stages 6–9 (terms/levels, students, fees, examinations), so each module gets its validation then, with the same helpers.

## 5j. Read-only data audit (prepared 2026-11-05)

Branch `refactor/data-audit` (from Stage 5). Script: `scripts/data-audit.js`. **Not run** (it needs your database; the sandbox has no access and no npm).

**How to run (about a minute):**
1. In MongoDB Atlas create a database user with the built-in **read** role only (or use a restored copy of the data).
2. `AUDIT_MONGO_URL="<read-only connection string>" node scripts/data-audit.js audit-report.md`
3. Send me `audit-report.md`. It holds counts and database ids only (no names, phones, emails or index numbers); keep it private anyway.

**Safety:** it uses its own variable (never `MONGO_URL`), does not load the app's models (loading a model creates indexes, which is a write), and calls only find/aggregate/count/indexes. `autoIndex` and `autoCreate` are off.

**What it checks:** duplicate index numbers, usernames and emails (ignoring case/spaces, and across schools); records without a school or pointing at a missing school; orphans (terms, levels, courses, subjects, students, fees, examinations, attendance, parents) and cross-school references; level/student list mismatches; schools with several or no current term; duplicates that would block new unique indexes (examinations, fee records, attendance, courses, subjects, levels, grade names); payments with missing or negative amounts, no receipt id, or more than 2 decimals; score records outside 0-100; and the indexes that exist today (to compare with the models, e.g. the term index).

## 5k. Stage 6 — term and level lifecycle (prepared 2026-11-05)

Branch `refactor/stage-6-term-lifecycle` (from `refactor/data-audit`, so Stage 5 and the audit script are included). **Not executed** (only `node --check`). New suite: `tests/term-lifecycle.test.js`. **The data audit has not been run yet**, so nothing here adds a database index automatically.

| Area | Change | Compatibility / confirm |
|---|---|---|
| Create term (`POST /terms`) | everything is validated before anything is written (details, dates, list sizes, index numbers, carried-over students); writes run one class at a time; if a step fails, everything this request created is removed (`common/rollback.js`). Before, a duplicate index number answered twice and left the term behind, and failures left half-built terms | same payload and success body. The duplicate check is now **global** (index numbers are unique across schools) and also catches repeats inside the request |
| Create term | imported students accept only the listed personal fields (no `school`, `_id`, `active`, `createdBy` from the client); carried-over students must belong to the school; a grade system is reused only from the same school; `initials` is now copied onto the level (the model requires it, so creating a term with classes could not have worked before) | **please test creating a term with classes in the UI**: this part could not have worked as written |
| Status (`PATCH /terms/:id?status=`) | other current terms are archived first, then the chosen one is set, so a school can never end up with two current terms | |
| Teachers' term list | `GET /terms/sessions` filtered on `"curent"`; fixed to `"current"` | teachers now see the current term there |
| Removing terms | a term holding students, scores, payments or attendance cannot be removed (409, "Archive it instead"); an empty one is removed with its empty classes, courses, fees, subjects and unused grade system; bulk removal is all or nothing | **this makes the "remove session" button safe**: it only works for empty terms; use archive otherwise |
| Assignment emails | course/class assignment and unassignment: the in-app notification and email are sent after saving and failures are logged, not returned as errors (`common/notify.js`). Unassigning a class that has no teacher no longer tries to notify nobody | |
| Schema | removed a malformed index declaration on terms (it put `unique`/`partialFilterExpression` in the key list; MongoDB rejects it, so it never existed and only logged an error at startup) | |
| Migration | `scripts/migrations/001-one-current-term.js`: dry run by default; with `--apply` creates a partial unique index "one current term per school", but only if no school currently has two current terms. Never changes documents. Rollback: `db.terms.dropIndex("one_current_term_per_school")` | run the data audit first |

**Not changed on purpose:** `POST /levels/generate` (no client calls it; its algorithm is incoherent and it is guarded admin-only), term/level moving of existing students between terms, and the "teacher can read every student" question. Transactions are not used because they need a replica set; the rollback helper works on any MongoDB.

## 5l. Stage 7 — students, parents and teachers (prepared 2026-11-10)

Branch `refactor/stage-7-people-lifecycle` (from the Stage 6 branch). **Not executed** (only `node --check`). New suite: `tests/people-lifecycle.test.js`. Parent and teacher routers were already hardened in Stage 4d (admin-only writes, deactivate not delete); this stage covers the multi-step creation paths.

| Area | Change | Compatibility / confirm |
|---|---|---|
| Create student (`POST /students`) | details validated before anything is written or uploaded; index number checked globally (case and spaces ignored); the student, login, exam record, fee record and parents are created together and removed again if any step fails; the class list is updated last with `$addToSet`; missing `parent` list no longer crashes; parent fields allow-listed and `school` forced to the caller's | same payload and success body (the new id) |
| Import (`POST /students/many`, type `file`) | rows allow-listed and validated (required fields, date, phone, email, max 1000 rows); repeats inside the file and index numbers used in ANY school are refused with the existing `isDuplicateError` body; all-or-nothing with rollback; password hashing no longer blocks the server (async, in chunks) | error text for a bad row is new: "Row N: ..." |
| Existing students into a class | no duplicate exam/fee records if run twice; class list uses `$addToSet`; exam and fee records now carry `school` (it was dropped because those models had no such field; added in Stage 8) | the old duplicate check wrongly rejected existing students that sent an index number; now only applied to file imports |
| Student edit (`PUT /students`) | the login contact sync is limited to the same school | |
| Default passwords | new students and teachers get `mustChangePassword: true`; the student login response includes `mustChangePassword`; cleared when the student resets their password or a staff member changes their own; set when an administrator resets a staff password. **Informational only: nothing is blocked** | decision still open: the portal could show a "change your password" prompt, or the API could be made to enforce it later |
| Bulk teachers | all-or-nothing instead of leaving some accounts created when one fails | |
| Gender setter | no longer crashes when gender is null | |

**Not changed on purpose:** moving a student between classes in different terms (class lists are per term, so removing old entries would erase history); validators on `PUT /students` (legacy phone numbers may not match the model pattern, so edits would start failing).

## 5m. Stage 8 — fees and payments (prepared 2026-11-10)

Branch `refactor/stage-8-fees-ledger` (from the Stage 7 branch). **Not executed** (`node --check` only; the pure money helper was run directly). New suites: `tests/fees-ledger.test.js`, `tests/unit/money.test.js`; `tests/schools-messages-fees.authz.test.js` updated (fees now need a real session). **No stored data is changed**: amounts stay plain numbers; only calculations and validation changed.

| Area | Change | Compatibility / confirm |
|---|---|---|
| Arrears (H-12a) | `POST /current-fees/student`: earlier terms' arrears were summed from fields of an array, so they were always 0. They are now computed per earlier term (that term's fee for that class, less what was paid, never below 0) | **numbers on screen will change**: students with unpaid earlier terms now show them in `previous`, `totalFees` and `totalOutstanding`. Check a few real students against your records |
| Missing fee record (H-12b) | creating the record on first use threw (`create(...).select`). Now an upsert, so it works and two requests make one record | no unique index yet (D-2), so a true simultaneous first call could still make two |
| Wrong term (H-12c) | current and previous fees were looked up by class only; now by class **and term** | |
| Divide by zero (H-12d) | percentage is 0 when no fee is set (was NaN/null) | |
| Rounding | every fee, paid, arrears and summary total is added in whole pesewas (`common/money.js`) so totals never show 0.30000000000000004 | storage unchanged (still plain numbers); moving to integer storage would need a data migration and is not done |
| Recording a payment | `paid` must be a positive amount with at most 2 decimals (numbers or numeric text, stored as a number); extra short plain fields (method, note) are kept; receipt id, time and issuer are always set by the server; max 500 payments per record; each payment is logged (who, receipt, amount) | invalid amounts now return 400 instead of being stored |
| Editing payments (`PUT /current-fees`) | payment list validated (0 or more, 2 decimals); the change is logged with the total before and after | still an administrator-only free edit. A proper "correction entry" model (append-only) is a possible later change |
| Deleting | a fee record with payments cannot be deleted (409); a fee structure with payments recorded against it cannot be deleted (409) | the delete buttons will show an error for those |
| Fee structures | items validated (amount 0 or more, 2 decimals, max 50); term and session must belong to the school; updates check ownership first; list endpoints no longer crash on a missing class or a bad id | |
| Schema | `school` added to `CurrentFee` and `Examination` (optional, indexed). It was being sent on creation but silently dropped because the field did not exist; older records still lack it and are scoped through their term | a backfill script can be added after the audit |

**Not changed on purpose:** the `/day` and `/summary` report formulas other than rounding; paginating `GET /current-fees`; refunds and receipts; integer-minor-unit storage.

## 5n. Stage 9 — examinations and attendance (prepared 2026-11-10)

Branch `refactor/stage-9-exams-attendance` (from the Stage 8 branch). **Not executed** (`node --check` only; the pure score rules in `common/scores.js` were run directly with a stubbed lodash). New suites: `tests/exams-attendance.test.js`, `tests/unit/scores.test.js`; `tests/students-exams-attendance.authz.test.js` updated for the new payload rules (scores need class/exams parts, attendance needs a real term/session and a class roster, comments are an object).

**Exam scores (H-5)**

| Area | Change | Compatibility / confirm |
|---|---|---|
| Totals (c) | `totalScore` and the overall score are computed on the server from `classScore + examsScore` (the client total is ignored; text numbers are converted, no more string joining); sums are exact to 2 decimals | stored totals now always agree with their parts |
| Bounds (c) | each part must be between 0 and its share of the term's split (e.g. "40/60": class ≤ 40, exams ≤ 60); with no split set, 0 to 100. A blank part counts as 0. Unknown fields on a score are dropped | **confirm the UI never lets a teacher enter a class score out of 100 when the split is not 50/50**; if it does, this will now return 400 |
| Remarks (b, g) | automatic remarks are generated only while a record has none, or while they are still automatic (`comments.autoGenerated`). Hand-written comments are never replaced by saving scores. The `EXCELLENT[VERYGOOD.length]` slip is fixed | `PUT /examinations/comments` now takes an object of short text values (an invalid body is 400, no upsert) |
| Lost updates (d) | scores are saved with a version check and retried, so two teachers saving the same student keep both changes (409 only after 5 clashes) | |
| Bulk upload | every row is validated first (one bad row rejects the whole upload, "Row N: ..."); students are matched by index number ignoring case; rows for unknown students are skipped (they used to write a blank subject entry), a student with no exam record no longer crashes the upload; several rows for one student are supported; term must belong to the school | |
| Publishing (a) | positions on `GET /examinations/publish` used the wrong id (an array), so ranks were wrong; fixed. One failing report template no longer sends a second response; email and SMS sends are now actually awaited | still a GET that sends messages (the client calls it that way) |
| First view | `POST /examinations/student/academics` could never create the missing record (`createdBy` was missing); fixed, and it no longer crashes if a class is gone | |
| Audit trail | each score save is logged (who, record, subjects) | |

**Attendance (H-14)**

| Area | Change | Compatibility / confirm |
|---|---|---|
| One register per class and day | all routes find the register by class and the UTC calendar day, and store midnight UTC. The two write routes used different keys and date formats, so one day could get several registers | existing registers with a time of day are still found; **old duplicates are not merged** (the audit script reports them) |
| Entries | entries must be students of the class; names and gender come from the class, not the client; status text max 20 characters; max 1000 entries | an entry for a student not in the class list now returns 400 |
| Dates and scope | a valid date is required; no dates more than a day ahead; the term and session must belong to the school (checked when saving, and when a blank register is created on first view) | |
| Edit | `PUT /attendances` validates the entries the same way | |

**Not changed on purpose:** the aggregate-grade rule (`generateTotalGrade` uses fixed mark thresholds, which is a school rule, not a bug); publish/lock states for results (a "published" flag with edit locking needs a product decision); the unique index on registers and exam records (D-2: wait for the audit); the per-register user lookup in attendance history (Stage 10).

## 5o. Stage 10 — cleanup, performance and documentation (prepared 2026-11-11)

Branch `refactor/stage-10-cleanup` (from the Stage 9 branch). **Not executed** (`node --check` only; the API reference generator was run). New suite: `tests/cleanup.test.js`, `tests/unit/api-reference.test.js`.

| Area | Change | Notes |
|---|---|---|
| "Duplicate schema index" warning | the school `code` index was declared twice (unique on the field and again as a plain index) and `User.username`/`email` declared both `unique` and `index`; the extras are removed. A test now fails if any model declares an index twice | no index is dropped from existing databases, and the unique index on `code` is unchanged |
| Grading system names | the default name was computed once when the app started, so every new grading system got the same name (and the unique `name` index rejected the second one). It is now computed per document | |
| Jest "open handle" warning | the database connection is closed after each test file (`tests/setup/after-env.js`) | |
| Attendance history | one query for all the people who took registers instead of one query per register; bad `session`/`term` now return an empty list instead of an error | same response shape |
| Pagination | `GET /attendances` and `GET /current-fees` accept optional `?page=&limit=` (same behaviour as the other lists: without them nothing changes) | order is by creation, as before |
| Documentation | `docs/api-reference.md` (generated from the code, 198 endpoints with their guards; `node scripts/generate-api-reference.js`, and a test fails when it is out of date), `docs/database.md`, `docs/deployment-and-migration.md` | |

**Still open after Stage 10 (for you to decide or schedule):**
1. Run `scripts/data-audit.js` against production data (read-only) and review the report: it decides the unique-index migrations (one register per class and day, one exam record and fee record per student per term) and any cleanup of old payments or duplicate registers.
2. Backfill `school` on older exam and fee records (optional, after the audit).
3. Any staff role can still read all students of its school; student login and refresh fail when a school has no current term; `/levels/generate` is unused and untouched; legacy models `CurrentLevel`, `CurrentLevelDetail`, `OverAllScore` appear unused (confirm before removing).
4. A "published" state with edit locking for results, and append-only correction entries for payments, need product decisions.
5. The admin and student web apps have only had the `/platform` screen added; the UI refactor is a separate phase. Check in the UI: creating a term with classes, entering scores on a non-50/50 split, payment recording, arrears display.
6. Client-visible behaviour changes are collected in section 5 of this file and in `docs/legacy-quirks.md`.

### 5p. Pilot support changes (cookies and exam summary)

- **Cookies:** `common/cookies.js` reads `COOKIE_DOMAIN`, `COOKIE_SAMESITE`, `COOKIE_SECURE`. The hard-coded `school-portal-aivn.onrender.com` Domain is gone from both login cookies, both logout clears and the session cookie in `app.js`. Defaults give a host-only, Secure, SameSite=None cookie, which is what the old setting produced when the API ran on that host. See `docs/deployment-and-migration.md`. Tests: `tests/unit/cookies.test.js` (not run by me, same assertions run in plain Node).
- **Exam details (`GET /examinations/details?level=`):** `common/examSummary.js` now computes the numbers. Contract change, same field names: `passStudents` / `failStudents` count only students whose results are complete for every subject (before, students with nothing entered counted as failed); `highestMarks` / `lowestMarks` / `averageMarks` use only students with at least one result; the pass mark stays half the maximum. New fields: `enteredStudents`, `completeStudents`, `incompleteStudents`, `passMark`, `maxScore`. NaN is no longer possible for a level without subjects. Tests: `tests/unit/examSummary.test.js`, `tests/exam-summary.test.js` (not run).

## 6. Known risks to the refactoring itself

- Behaviour that "looks wrong" may be relied on by a UI (create-on-read attendance, 404-for-bad-credentials, 403-on-expiry, bare-string bodies). Mitigation: contract tests + legacy-quirks table; change one quirk per release.
- Enforcing authorization can block a legitimate flow nobody documented (especially for the student portal and teachers). Mitigation: `ENFORCE_AUTHZ` flag, staged rollout, access-matrix tests.
- Rotating JWT secrets forces re-login; enabling SMTP TLS verification may expose a misconfigured mail provider.
- Data migrations touch production financial and academic records; each needs backup, rehearsal, verification, and a rollback note.

## 5q. No advance payments (2026-11-15, owner decision)

- `common/feeBalance.js`: `termFeeFor`, `previousArrears`, `balanceOf`, `paymentLimit`, `overpaymentMessage`.
- `POST /current-fees`: refuses a payment above what is owed (400); atomic `$expr` guard against simultaneous payments (409); the stored `outstanding` is computed by the server; the payment keeps `termFees`, `arrears`, `paidBefore` so a receipt reprints unchanged.
- `PUT /current-fees`: an edit cannot raise the total above what is owed.
- `PUT /fees`: lowering a class's fees is refused (409) when a student has already paid more than the new total.
- `GET /current-fees/receipt/:invoice`: staff of the same school, 404 otherwise.
- **Oldest term first (2026-11-16, owner decision):** `common/feeAllocation.js` (pure: `compareTerms`, `allocate`, `summarize`, `planOverflowMoves`) and `common/feeBalance.js` (`ledgerFor`, `planPayment`). A payment is split over the student's records, oldest term first, ending with the term it was recorded against; each part is written to that term's own record with the same receipt number and its own atomic "still fits the fee" check; if a part no longer fits, parts already written are pulled back (by receipt number) and the request answers 409. Each entry keeps `paid` (its part), `receiptTotal`, `appliedTo`, `termFees`, `arrears`, `paidBefore`, `paidThisTerm`. The receipt endpoint gathers all parts. Arrears are the earlier terms' own remaining (no double counting). Editing a record's payments is limited to that term's fee; lowering fees is refused if a student has paid more than the new total.
- Term order: the term's `from` date, then term number, then creation time.
- Migration `scripts/migrations/002-oldest-term-first.js` (dry run by default) moves existing overpayments onto older owing terms; see `docs/deployment-and-migration.md`.


## 5r. First-login password prompt (2026-11-17)

See row U5f in `ui-refactor-plan.md`. Server: `mustChangePassword` returned on staff login/verify and student refresh; new `POST /student-auth/change-password`; staff `PUT /users/reset` validated (new password at least 8 characters, different from the old one). API reference regenerated (200 endpoints). Fixed at the owner's request: the student app's *Remember me* no longer saves the password (ID only); an old saved password is purged on app start. Prompt confirmed mandatory.

## 5s. Exams: publishing report cards (2026-11-17)

See row U5g in `ui-refactor-plan.md`. New `common/reportDelivery.js`; `/examinations/publish` and `/examinations/:id?publish=true` now answer with delivery counts (200), 502 when every send failed, 422 when nobody has a phone/email, 404 when there are no results, 400 for an unknown channel. Open items: publish is a GET that sends messages (move to POST); no publish record, so a second publish sends again.

## 5t. Publishing in the background (2026-11-17)

See row U5h in `ui-refactor-plan.md` and *Background jobs and live updates* in `deployment-and-migration.md`. New: `models/reportPublicationModel.js`, `services/reportPublishing.js`, `services/studentReport.js`, `jobs/` (queue, handlers, recovery), `realtime/socket.js`, `config/origins.js`, `worker.js`. API: POST `/examinations/publish`, POST `/examinations/:id/publish`, GET `/examinations/publications`; reference regenerated (202 endpoints). Open: new packages not installed or run here.

## 5u. Students: add, import, list, disable (2026-11-18)

See row U5i in `ui-refactor-plan.md`. Server: `GET /students/index-number` compares trimmed lower-case; `POST /students/many` reports all bad rows at once. Client: add-student draft kept for the tab only; `useLevel` exposes `levelError` and no longer looks loaded before it is. Open: student edit screens still use Formik.


## 5v. Terms, sessions and levels (2026-11-18)

See row U5j in `ui-refactor-plan.md`. Client only: term, session and level API calls now throw the server's error instead of returning it (a refused delete or switch looked like success); 12 screens moved to `mutate` with object-form cache refresh; delete-term wording matches the server rule (a term with records is archived, not removed). No server change.

## 5w. Student edit screens (2026-11-18)

See row U5k in `ui-refactor-plan.md`. Server: `PUT /students` with `type: "medical"` keeps only the six Yes/No answers and the emergency contact (400 on a bad value). Client: medical and academic edits now send their `type` (before, they saved nothing but answered success); parent API throws; parent and medical dialogs on React Hook Form. Open: class change does not remove the student from the old class list; previous-school report stored as a data URL.

## 5x. Errors returned as results, and user screens (2026-11-19)

See row U5l in `ui-refactor-plan.md`. Client only. Every API module now throws the normalised error; a test guards it. 44 screens use `mutate`; user role options match the server (administrator, teacher). Open: User Add/Edit/password reset still Formik.

## 5y. User forms and administrator safety (2026-11-19)

See row U5m in `ui-refactor-plan.md`. Server (`routes/userRoute.js`): a school keeps at least one active administrator and nobody disables, demotes or removes themself (409); both admin password-reset routes require 8 to 128 characters and set `mustChangePassword`; new users created by an administrator are flagged; own-profile password changes need 8 characters. Client: Add/Edit/Reset on React Hook Form.

## 5z. Teacher screens (2026-11-19)

See row U5n in `ui-refactor-plan.md`. Server: teacher username edit checked globally (400); a deactivated teacher cannot be assigned a class (`PUT /levels/assign-teacher`, 400) or a course (`POST`/`PUT /courses`, 403) (`staffInSchool(..., { activeOnly: true })` in `middlewares/tenant.js`). Client: teacher add/edit on React Hook Form; deactivate and reactivate; assign screens without Formik.

## 5aa. Teacher lists and the assign dialog (2026-11-19)

See row U5o in `ui-refactor-plan.md`. Server: `GET /teachers/:id` is 404 when the teacher is not in this school (or is not a teacher). Client: Assign Teacher to Class offers only active teachers and classes without a class teacher and shows the server's reason; teacher list and assigned lists show *Try again* and no longer put the photo in the address.

## 5ab. Deactivating a teacher frees their work (2026-11-20, owner decision)

See row U5p in `ui-refactor-plan.md`. Server: `common/teacherWork.js` `releaseTeacherWork` clears the teacher from `Level.teacher` and `Course.teacher` in terms that are not archived, whenever a teacher is deactivated or removed (teacher and user routes); `GET /teachers/courses` shows a teacher only their own courses.

## 5ac. Messages tell the truth about delivery (2026-11-20)

See row U5q in `ui-refactor-plan.md`. Server: `common/messageDelivery.js`; `/messages/quick`, `/bulk`, `/resend` answer with what was sent (200), 502 on failure or partial delivery, 422 when nobody can be reached; the Teachers group reads staff users; deactivated people are skipped; SMS carries plain text. Client: Bulk and Quick Message on React Hook Form with a confirmation before a group send; Bulk Messages no longer uses the unsupported `useMutation(fn)` form.

### 5ac addendum (2026-11-20)

Rich text is sanitised on display (`lib/safeHtml.js`, both apps); `downloadTemplate` throws; SMS length counter; `config/sms/messenger.js` `smsText` (no stray spaces, no "undefined").

## 5ad. Announcements and events (2026-11-20)

See row U5r in `ui-refactor-plan.md`. Server: `common/communications.js` (validation, priority colours, non-fatal notifications); the colour is derived from the priority; students see only active announcements and events; blank dates become null. Client: Edit Announcement on React Hook Form; announcement and event lists show *Try again* instead of an empty list; More Events loads (it used `user.id`); New/Edit Event show their date errors, keep a typed type, validate end against start; Edit Event edits the dates.

## 5ae. Notes and notifications (2026-11-20)

See row U5s in `ui-refactor-plan.md`. Server: `PUT /notes/order` and an ordered `GET /notes`; note edits answer `message` on refusal. Admin client: the header no longer depends on the notification request; the drawer shows loading/error; notes forms close only on success; board order saved. Student app: notes and notifications API modules throw instead of returning errors (the other nine still return them; U6).

## 5af. Settings screens (2026-11-26)

Branch `ui/u5t-settings`, built on `ui/u5s-notes-notifications`. Written, not run.

- **Lying save fixed:** `PATCH /terms` with an unknown `type` answered "Changes Saved!" and saved nothing. The type, headmaster details and report settings are now validated (`common/settingsRules.js`).
- **School information** now updates the app's school state after saving (it only wrote browser storage, so the rest of the app kept the old name until re-login), and shows the server's reason in the form.
- **Badge and signature uploads** check type and size before sending, and show the server's reason.
- **Holidays:** `?year=` filter now works, errors carry `message`, no fake empty list, name/date required, an emptied date no longer crashes, delete asks first.
- **Dead code removed:** `ReportCustomization.jsx` (unreferenced) and ~180 lines of commented-out Formik code.
- **Checks:** client JSX could not be syntax-checked this time (esbuild is not installed in the sandbox); tests are written but not run.
- **Next:** reports and printing.
