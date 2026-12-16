// Build settings that let both apps (client/ and student/) import from this folder as "@shared/...".
// Each app's vite.config.js spreads these in, so the two stay in step.
//
// Files in this folder sit OUTSIDE both app folders, so a plain `import "@mui/material"` written
// here would be looked up from this folder and not found (the packages are installed inside
// client/ and student/). `dedupe` tells Vite to always look up these packages from the app that is
// being built. That also means each app uses its own copy, for example MUI 6 in the admin app and
// MUI 7 in the student app, and only one copy of React and React Router ever loads.
//
// Rule: a file in this folder may import only (a) packages listed in `sharedDedupe` and (b) other
// files in this folder. tests/unit/sharedFolder.test.js enforces both.

import { fileURLToPath } from "node:url";

const here = fileURLToPath(new URL("./", import.meta.url)).replace(/[\\/]$/, "");
const repoRoot = fileURLToPath(new URL("../", import.meta.url)).replace(/[\\/]$/, "");

export const sharedDedupe = [
  "react",
  "react-dom",
  "react-router-dom",
  "react-hook-form",
  "@hookform/resolvers",
  "yup",
  "prop-types",
  "@mui/material",
  "@mui/system",
  "@mui/icons-material",
  "@emotion/react",
  "@emotion/styled",
];

export const sharedResolve = {
  alias: { "@shared": here },
  dedupe: sharedDedupe,
};

// The dev server refuses to serve files outside the app folder unless told otherwise.
export const sharedServer = { fs: { allow: [repoRoot] } };
