import { elevation, tokens } from "./tokens";

// ----------------------------------------------------------------------
// MUI wants an array of 25 shadows (elevation 0..24). The design system has two levels:
// Level 1 for popovers and menus, Level 2 for modals and drawers. Elevations 1-4 use Level 1,
// everything higher uses Level 2.

export default function shadows(mode = "light") {
  const { level1, level2 } = elevation(mode);
  const list = ["none"];
  for (let i = 1; i <= 24; i += 1) list.push(i <= 4 ? level1 : level2);
  return list;
}

export { tokens };
