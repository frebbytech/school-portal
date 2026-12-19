

## 5ah. Remaining Formik screens (2026-12-02)

See row U5v in `ui-refactor-plan.md`. Client only, branch `ui/u5v-remaining-formik`. No Formik import is left in either app (guarded by `noFormik.test.js`). Real bugs found while moving the forms: *Edit my account* sent the whole sign-in token with every save; the grade forms allowed overlapping mark ranges and Edit merged rows that shared a remark (dropping grades); bulk photo uploads built no request. Open: `npm uninstall formik` after a good build. Written, not run. Next: transfers/promotion, student list paging, then U6.


## 5ai. Student API errors (2026-12-03)

See row U6a in `ui-refactor-plan.md`. Student app only, branch `ui/u6a-student-api`. Ten API modules returned the server's error as data; they now throw, and the screens that depended on fake defaults (fees showing GHS 0, empty event lists, zero scores) show a retry message instead. Open: the attendance dashboard is still hard-coded; the rest of U6 (mobile-first, MUI 7, `moment`). Written, not run.

## 5aj. Student attendance dashboard (2026-12-04)

See row U6b in `ui-refactor-plan.md`. Student app only, branch `ui/u6b-attendance-dashboard`. The dashboard showed invented figures and ignored the loaded record; it now computes the student's real rate, months and absences. Open: the History tab is a placeholder; rest of U6. Written, not run.

## 5ak. Student app: moment removed (2026-12-04)

See row U6c in `ui-refactor-plan.md`. Branch `ui/u6c-student-dates`. One date helper, no `moment`, invented fee due dates removed. Open: `npm uninstall moment`, then the rest of U6. Written, not run.

## 5al. Student app: MUI 7 clean-up (2026-12-04)

See row U6d in `ui-refactor-plan.md`. Branch `ui/u6d-mui7`. Old Grid props that MUI 7 silently ignores (forgot-password layout among them) and deprecated input props are fixed; a test guards them. Open: replace `@material-table/core`; `npm uninstall @mui/styles @material-ui/core material-table`. Written, not run.

## 5am. Student app: plain tables (2026-12-04)

See row U6e in `ui-refactor-plan.md`. Branch `ui/u6e-plain-tables`. `@material-table/core` replaced by a small MUI table on the two screens that used it. Open: `npm uninstall @material-table/core`. Written, not run.

## 5an. Student result page and report card (2026-12-04)

See row U6f in `ui-refactor-plan.md`. Branch `ui/u6f-results`. Student wording, server totals, no NaN or undefined, retry on failure, and the A4 print fix for the report card. Open: a print check by eye; phone layout of the card. Written, not run.

## 5ao. Absence reasons: a fixed list (2026-12-05)

See row U6g in `ui-refactor-plan.md`. Branch `ui/u6g-absence-reasons`. Reason code plus note per absence, validated by the server, a dropdown on the teacher screen, shown to students. Open: the wording of the list; an absences-by-reason report. Server rules run in Node; tests not run.

## 5ap. Student app: phone fixes, first pass (2026-12-05)

See row U6h in `ui-refactor-plan.md`. Branch `ui/u6h-mobile`. Viewport-height units, report card fit-to-width, full-screen dialogs on phones, a dead sample-data table removed. Not seen on a screen: screenshots from a phone are needed for the rest. Written, not run.

## 5aq. Absences by reason: admin report (2026-12-05)

See row U6i in `ui-refactor-plan.md`. Branch `ui/u6i-absence-report`. New server report route and an admin page counting absences by reason, class and student. Open: class filter, CSV. Written, not run.

## 5ar. Student list paging and class moves (2026-12-06)

See row U7a in `ui-refactor-plan.md`. Branch `ui/u7a-student-paging-transfers`. The student list loads one page at a time from the server with search and class filter; moving a student to another class now removes them from the old class list and is limited to the same term. Open: promotion to the next session (needs an owner decision on fees); bulk moves. Written, not run.

## 5as. Promotion at the end of the year (2026-12-06)

See row U7b in `ui-refactor-plan.md`. Branch `ui/u7b-promotion`. The school sets the order classes move up in; an administrator previews a promotion between two terms, chooses promote, repeat or graduate per student, and confirms. The server decides every destination and changes nothing if any choice is wrong. Open: fees are not carried or checked beyond arrears staying on old records. Written, not run.

## 5at. Promotion: fee check (2026-12-07)

See row U7c in `ui-refactor-plan.md`. Branch `ui/u7c-promotion-fees`. The promotion preview shows each target class's fee (or that none is set), what each student already owes, and warns on the confirmation. Nothing is blocked. Open: students with no fee record show as owing nothing. Written, not run.

## 5au. Fees carried to the next term (2026-12-07)

See row U7d in `ui-refactor-plan.md`. Branch `ui/u7d-fees-carry-over`. Owner rule: a student who was in a class in an earlier term owes that term's unpaid fee in the next, even with no fee record; a student who joined later is not charged for earlier terms. Payment screen and promotion preview use one rule. Arrears will rise for students with no records: check a few classes before deploying. Written, not run.

## 5av. Absence report: class filter, CSV, teacher access (2026-12-08)

See row U7e in `ui-refactor-plan.md`. Branch `ui/u7e-absence-extras`. A class box, two CSV downloads (by class, students) and the page for teachers (their own classes only). Written, not run.

## 5aw. Fix: calendar crash while events load (2026-12-08)

See the fix row in `ui-refactor-plan.md`. Branch `fix/calendar-loading-prop`. Both dashboards' calendars crashed while events loaded because a flag was passed to FullCalendar's `loading` callback; fixed, with a guard test in each app. Written, not run.

## 5ax. Accessibility and bundle pass (2026-12-08)

See row U7f in `ui-refactor-plan.md`. Branch `ui/u7f-a11y-bundle`. Icon-only buttons named, images given `alt`, clickable cards made keyboard-usable (`lib/a11y.js`), guard tests in both apps; `xlsx` loaded on demand for header checks, editor stylesheet from `react-quill-new`, four dead files removed. The owner's uninstall list and a before/after build size are the remaining steps.

## 5ay. Known items closed (2026-12-08)

See row U8 in `ui-refactor-plan.md`. Branch `ui/u8-known-items`. Announcement audience stored and enforced; event photos stored as files (migration 003); receipt balances worked out by the server; the admission form is no longer cleared by a cancelled print; SMS delivery reports (callback with a shared secret) so *accepted* and *delivered* are different. Open: your provider's real field names; report-card publishing is not tracked; email cannot be confirmed. Written, not run.

## 5az. Administrators set a student's password (2026-12-12)

See row U9 in `ui-refactor-plan.md`. Branch `ui/u9-student-password`. New administrator-only route and a Sign-in Password section on the student's profile; the student is asked to choose their own password at the next sign-in unless the box is unticked. Written, not run.

## 5ba. Password notice and sign-out (2026-12-13)

See row U10 in `ui-refactor-plan.md`. Branch `ui/u10-password-notify-signout`. The admin-set password can be sent by SMS and/or email to the student and/or parents (never stored or logged; the password is set even if sending fails). Sessions are ended with a per-student cut-off (`sessionsValidFrom`), not a per-device list. Written, not run.

## 5bb. Fix: Edit Student Save Changes did nothing (2026-12-13)

See the fix row in `ui-refactor-plan.md`. Branch `fix/student-edit-save`. The edit form's validation schema checked level, house and department, which the dialog does not show, so submit failed silently. Schema trimmed to visible fields, invalid forms report themselves, photo uploads as a file after the details. Written, not run.

## 5bc. Delivery status from Arkesel (2026-12-13)

See row U11 in `ui-refactor-plan.md`. Branch `ui/u11-arkesel-status`. The owner uses Arkesel, whose callback differs from the one built in U8, so delivery is now checked on request: a button in the message dialog asks Arkesel's batch report for the SMS still waiting. Written, not run; the send answer's real fields are still to be confirmed with one real send.

## 5bd. Fix: four test mistakes (2026-12-13)

See the fix row in `ui-refactor-plan.md`. Branch `fix/test-failures-after-u11`. Only tests changed: a missing session and term, an `undefined` that became a default argument, a duplicated amount on the receipt, and multipart parsing under jsdom. Written, not run.

## 5be. Admin app: plain tables (2026-12-13)

See row U12 in `ui-refactor-plan.md`. Branch `ui/u12-data-table`. `material-table` replaced by `DataTable` on all 33 files that used it, keeping sorting, search, paging, selection and Delete, column picker, CSV download, refresh, add and expandable rows. Open: `npm uninstall material-table @mui/styles` in `client/`. Written, not run.

## 5bf. Fix: two test mistakes and three lint errors (2026-12-14)

See the fix row in `ui-refactor-plan.md`. Branch `fix/test-failures-after-u12`. Tests and three small lint errors in my own code only. Written, not run.


## 5bg. Admin app: smaller first download (2026-12-14)

See the U13 row in `ui-refactor-plan.md`. Branch `ui/u13-bundle-split`. More screens load when opened, Chart.js is registered by the chart components instead of `App.jsx`, `vite.config.js` splits big libraries into their own files, and a guard test keeps heavy libraries out of the first download. Written, not run; the new sizes need the owner's `npm run build`.

## 5bh. Fix: older lint errors and a stray CSS line (2026-12-14)

See the fix row in `ui-refactor-plan.md`. Branch `fix/lint-and-css-cleanup`. Eight files and one CSS line; text unchanged on screen. Written, not run.

## 5bi. Report-card delivery tracking (2026-12-14)

See the U14 row in `ui-refactor-plan.md`. Branch `ui/u14-report-delivery`. Per-student delivery record, a status check against Arkesel, resend to failed only, and a Delivery details dialog on the report screens. Written, not run.

## 5bj. Fix: student app on a phone (2026-12-14)

See the fix row in `ui-refactor-plan.md`. Branch `fix/student-phone-layout`. Two pop-ups and two profile-row components made to fit a phone screen. Found by reading the code, not by looking at a phone. Written, not run.

## 5bk. Fix: publishing found no results for records with no school (2026-12-15)

See the fix row in `ui-refactor-plan.md`. Branch `fix/publish-no-school-records`. Two routes now set the school on the records they create, publishing accepts older records without one, and migration 004 fills the school in on existing records. Written, not run.

## 5bl. Fix: delivery-tracking test and API reference (2026-12-15)

See the fix row in `ui-refactor-plan.md`. Branch `fix/u14-test-and-api-docs`. A test used the wrong name format; the generated API reference was refreshed. No app code changed. Written, not run.

## 5bm. Fix: student app pages too wide for a phone (2026-12-15)

See the fix row in `ui-refactor-plan.md`. Branch `fix/student-phone-overflow`. One layout bug (the page column could not shrink below its widest table) made the fee history and My Result pages scroll sideways; fixed in `Root.jsx`, plus two small tidy-ups. Found from the owner's phone screenshots. Written, not run.


## 5bn. Fix: Arkesel delivery status check read the wrong field (2026-12-15)

See the fix row in `ui-refactor-plan.md`. Branch `fix/arkesel-message-status`. The owner's real report-card SMS was delivered, but "Check Delivery Status" answered "No new reports from provider yet". Arkesel's batch status reply keeps each message's state in `message_status`; `parseLookup` only looked for `status`. It now reads `message_status` first. Confirmed against the real reply the owner pasted. Applies to both staff messages and report-card publications, which share the reader. Written, not run.


## 5bo. U3d step 1: drift guard for files shared by the two apps (2026-12-16)

See the U3d row in `ui-refactor-plan.md`. Branch `ui/u15-shared-kit`. Measured first: 46 theme and component files are identical in `client/` and `student/`; 6 theme files differ (the palette, the theme set-up, global styles, type scale, and the Button and Input overrides). Added `tests/unit/sharedUiFiles.test.js` to keep the 46 in step (line endings ignored). Chosen over a shared folder because the apps are separate builds on different MUI versions (6 and 7) and I cannot run a build here. The owner wants one palette for both apps; the colour choice is pending. Written, not run.


## 5bp. U3d step 2: one palette for both apps (2026-12-16)

See the U3d row in `ui-refactor-plan.md`. Branch `ui/u15-shared-kit`. The owner chose the student app's teal `#009fb7` for both. The admin app moves from navy (`#012E54`, shades `#345876`, `#678298`, `#012543`, `#011c32`) and peach (`#ffc09f` and shades) to the student palette's teal and amber (`#f59e0b`) shades. `palette.js` is identical in both apps and on the drift guard's list. The student app also had hard-coded navy in several places (calendar and date-picker CSS, `NavLinkItem`, `BirthdayItem`, the particles config and two pages); those are now teal too, so the student app no longer mixes two blues. Note: white text on `#009fb7` has a contrast ratio of about 3.2:1, which passes for large text and controls but not for small text (4.5:1). The `dark` shade, `#007f92`, passes at about 4.7:1. Written, not run.


## 5bq. U3d step 3: a shared folder both apps import from (2026-12-16)

See the U3d row in `ui-refactor-plan.md`. Branch `ui/u16-shared-folder`.

**What moved.** Surveyed the 47 files that were identical in `client/` and `student/`. 41 imported only packages or other shared files; of those, one is an empty unused file (`StudentInput.jsx`), so 40 moved to `shared/theme` and `shared/components`. Not moved: the 2 CSS files (a CSS file cannot be re-exported), `theme/overrides/index.js` (imports `Input` and `Button`, which differ), `useGlobalAlertSuccess` (imports an app context), `ExamsScoreItem` (imports an app config file), `DataSkeleton` (imports a sibling that differs), and the empty file. These seven are still identical copies, guarded by `tests/unit/sharedUiFiles.test.js`.

**How the apps reach it.** Each app keeps a two-line file at the old path that re-exports from `@shared/...`, so no existing import had to change. Checked: all 179 imports of moved files, in both apps and their tests, ask only for names the re-exports provide.

**The one technical trap.** Files in `shared/` sit outside both app folders, so a plain `import "@mui/material"` there would be looked up from `shared/` and not found. `shared/viteShared.mjs` lists the 12 packages in `resolve.dedupe`, which makes Vite resolve them from the app being built. Side effects, both wanted: each app keeps its own MUI (6 in admin, 7 in student) and only one copy of React and React Router loads. The same file sets `server.fs.allow` so the dev server may serve files outside the app folder, and the `@shared` alias. Vitest merges the same settings.

**Rule for shared files.** They may import only the listed packages and other shared files, never anything from `client/src` or `student/src` (`shared/README.md`, enforced by `tests/unit/sharedFolder.test.js`).

**Guards.** The guards that scan `src` (MUI 7 patterns, mobile, accessibility, no moment, no formik, no legacy table, calendar props) now also scan `shared/`, because the moved files no longer sit in `src`. The first-download guard's import walker follows `@shared/`: 16 shared files load at start and no heavy library is reached.

**Hosting.** The front ends must now be built from a checkout of the whole repository. On Vercel, turn on "Include source files outside of the Root Directory in the Build Step" for both projects (see `deployment-and-migration.md`).

**Loose end found.** `prop-types` (3 shared files) and `@mui/system` (1) are imported directly but not listed in either app's `package.json`; they work because MUI installs them. Recommended: `npm install prop-types @mui/system` in both apps.

Written, not run: no packages are installed here, so no build or test run was possible. Checked in Node instead: the new and edited test files (94 checks), the first-download walker, and the import/export match above.

## 5br. U17: the Uko-style theme for both apps, in teal (2026-12-17)

The owner chose the Uko admin template as the design, keeping the school's teal and copying the layout, starting with the admin app and then the student app, including dark mode. The design system is saved as `docs/uko-design-system.md` (with a note on what differs and why).

**What was built (all in `shared/theme/`, so both apps get it):**
- `tokens.js`: colours for light and dark, the teal ramp, the radius scale (2/4/6/8/12/50%) and the two elevation shadows.
- `palette.js`, `shadows.js`, `customShadows.js`, `typography.js`: now take a mode (light or dark). Type is Public Sans on a 14px body; the student app's type scale (it used /15) is now the same as the admin's, so student text is about 7% larger.
- `overrides/`: Button, Input, Card, Paper, Table, Tabs, Chip, Dialog, Menu, Link, Divider rewritten or added; Tooltip and Backdrop restyled. The old `Label` and `Backdrop` overrides both styled `MuiBackdrop`, and the old merge kept only one; the new `index.js` merges them.
- `createAppTheme(mode)`, `ThemeProvider`, `ColorModeProvider`, `useColorMode()`, `colorMode.js`: the light and dark switch. The choice is saved in `localStorage` (inside try/catch), applied to the page as `data-theme`, and an inline script in both `index.html` files applies it before the first paint. A first visit starts in light; following the device setting waits until every screen has been checked in dark mode.
- The old per-app `theme/index.jsx`, `globalStyles.jsx`, `typography.js`, `overrides/Button.js`, `Input.js`, `index.js` are two-line re-exports. The one difference between the apps' global styles is gone: number-input spinners are hidden in both, and the student theme's `direction: 'ltr'` was dropped (it is the default).

**Contrast decisions.** Teal `#009fb7` is 3.2:1 on white, below the 4.5:1 small text needs. So filled buttons use `#007f92` (4.7:1), teal text on light surfaces uses `#007a8d` (5.0:1), light-mode secondary text moved from `#6b7280` to `#656c79`, and status chips use the dark shade of each colour. One accepted miss: teal text on the soft grey `#eceff1` is 4.36:1, a pairing the design does not use. Tests check every pair.

**Tests.** `appTheme.test.jsx` and `colorMode.test.js` in both apps (identical copies, kept in step by the guard). `tests/unit/sharedFolder.test.js` now accepts new shared files with no app copy and checks that every re-export points at a real shared file; `sharedUiFiles.test.js` lists no "different on purpose" files any more.

**What the owner will notice after merging:** Public Sans type, white cards with a thin border, 8px-radius sentence-case buttons, 40px inputs with a teal focus ring, tinted table headers, softer chips and dialogs. The sidebar and top bar do not change yet (U18), and there is no dark-mode button yet.

Written, not run: no packages are installed here, so no build or test run was possible. Checked in Node: all theme and test files parse, and every contrast pair in the tests passes.

## 5bs. U18: the admin shell in the new design (2026-12-17)

**One menu list.** The sidebar and the phone drawer were two hand-written copies of the same menu (about 800 lines between them), and the top bar's Search icon had no action. `pages/layouts/navConfig.js` now holds the menu once: `buildNav({ role, permissions })` returns the sections a person sees, `flattenNav` lists every page, `searchNav` filters them, `isCurrent` decides the highlighted entry. The sidebar (`Sidebar.jsx`), the drawer (`MiniSidebar.jsx`) and the page search (`NavSearch.jsx`) all read it through `SidebarNav.jsx` and `useNavSections.js`. Changes: Teachers' first sub-page icon is now the people icon (it was an unrelated bedroom icon on desktop and a list icon on phones); group sections replace the old divider lines (Overview, School, People and fees, Communication, Account, More; Teaching for teachers).

**Sidebar.** White, dotted right edge, school logo and name on top with a collapse button, the menu in the middle, Log out at the bottom. Rows are 40px with an 8px radius; the current page is a teal-tinted pill with teal text (`#007a8d`, 5:1); hover is a soft grey. Groups ("Students", "Teachers", "School Fees") open on click, start open when you are inside them, and are marked as expanded for screen readers. Collapsed, it is a 72px rail: names become tooltips and accessible names. `NavLink` supplies `aria-current="page"`.

**Page search.** Ctrl+K or Cmd+K, or the search button. It lists only pages the person can open. Type part of a name (all words must match, in any order, and the section counts), move with the arrow keys, Enter opens, Esc closes. It is an accessible combobox with a listbox.

**Top bar and frame.** Transparent bar with blur over the page grey; page search at the left; the session picker, notes, add-section, a dark-mode button, notifications and the account menu at the right. The page area uses the page background, content is limited to 1440px, and the page column has `minWidth: 0` so one wide table cannot widen the page. The footer is small grey text instead of a dark band. The dark-mode button is `shared/components/toggles/ColorModeToggle.jsx` (label "Dark mode", pressed state), ready for the student app.

**Not done here, on purpose:** most screens still have hard-coded whites and greys, so dark mode will look patchy until the U19 sweep. The `.mini-drawer-link` CSS in `index.css` is no longer used and can go in that sweep.

**Tests.** `navConfig.test.js` and `shell.test.jsx` (admin app). Checked in Node here: the menu logic (9 checks: roles, modules, empty sections, search, current page). Everything else is written, not run.

## 5bt. U19: dark-mode sweep of the admin app (2026-12-19)

**What was wrong.** U17 added a dark theme and U18 a dark-mode button, but about 55 screens set their own white or grey, so dark mode showed white panels with pale text.

**What changed**
- **Theme names instead of fixed colours.** White and grey backgrounds became `background.paper` / `background.neutral`, grey borders `divider`, error reds `error.main`, pale text `text.disabled`. This covers cards, skeletons, tables, dialogs, forms and the student, teacher, user, session, events, examination, fees and level pages.
- **Plain CSS follows the mode.** The theme now publishes CSS variables (`--surface`, `--page`, `--muted`, `--border`, `--text`, `--text-secondary`, `--error`, `--accent-text`, `--hover`, `--selected`). The calendar, date-picker and `index.css` rules use them. The old `body { background: #fff }` is gone because it would have overridden dark mode.
- **Paper stays paper.** Report cards, receipts, the fee history and statement, the exams record and the admission form are print documents. `shared/components/ForceLightTheme.jsx` renders them with the light theme and a white sheet in both modes, so what you see is what prints.
- **Charts.** Chart.js draws on a canvas and cannot read the theme. `lib/chartTheme.js` sets its text and grid colours from the `data-theme` attribute and redraws open charts when the mode changes. Bar labels stay white on the bars and tooltips stay as they were.
- **Left alone on purpose:** colour pickers (notes, houses), the login, find-school, error and about pages, the profile banner and the department cards (gradient banners that look the same in both modes), grade colours, and the teacher footer.

**Guard.** `noHardColors.test.js` fails if a screen or shared component uses a fixed white or grey background, a fixed grey border or fixed black text. Files that are allowed to are listed at the top of the test with the reason.

**Tests.** `noHardColors.test.js`, `chartTheme.test.js`. Checked in Node here: the guard's scan finds nothing, every changed file parses, and the shared-file guards pass (123 and 10 checks). Nothing was run in Vitest or a browser, so the look of each screen in dark mode is unchecked.

**Next.** The same shell, theme and sweep for the student app.

