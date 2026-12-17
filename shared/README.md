# shared/

Code used by **both** the admin app (`client/`) and the student app (`student/`). Both import it as
`@shared/...`. The old file locations in each app still exist as two-line re-exports, so existing
imports did not have to change. Edit the file in here, not the re-export.

## Rules (a test checks them: `tests/unit/sharedFolder.test.js`)

1. A file here may import only **packages listed in `viteShared.mjs`** (`sharedDedupe`) and **other
   files in this folder**. It must not import anything from `client/src` or `student/src`
   (for example `../../api/...`, `../../context/...`, `../../config/...`). If it needs app data,
   take it as a prop or a function argument.
2. A new file here needs no re-export; import it as `@shared/...`. If an app already has a file at
   the same path, that file must be a re-export (the test fails on a second real copy).
3. If a file here needs a new package, install it in both apps and add it to `sharedDedupe`.
4. The two apps use different MUI majors (admin 6, student 7). Only use MUI features that work in both.

## What is here

- `theme/`: the whole theme for both apps (since U17): design tokens (`tokens.js`), the palette and shadows for light and dark, type scale, every MUI component override, `createAppTheme(mode)`, the `ThemeProvider`, and `ColorModeProvider` / `useColorMode()` for the light and dark switch. See `docs/uko-design-system.md`.
- `components/`: inputs, list items, skeletons, dialog title, charts container, change-password form and similar pieces that were identical in both apps.
- `viteShared.mjs`: the alias and package settings both `vite.config.js` files use.

## What is not here (and why)

- Files that import app-only modules (`useGlobalAlertSuccess`, `ExamsScoreItem`, `DataSkeleton`).
  These stay in each app. `tests/unit/sharedUiFiles.test.js` keeps the identical ones in step.
- The two CSS files `theme/Calendar.css` and `theme/react-datetime.css` (a CSS file cannot be re-exported).

## Deploying

The front ends are now built from the whole repository, not from `client/` or `student/` alone.
On Vercel, turn on "Include source files outside of the Root Directory in the Build Step" for both
projects. A host that only checks out one folder will fail with "Could not resolve @shared/...".
