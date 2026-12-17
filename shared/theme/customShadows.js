import { elevation, tokens, teal } from "./tokens";

// ----------------------------------------------------------------------
// Extra named shadows read by the apps as theme.customShadows.*. Cards are flat with a border in
// this design, so `card` is only the faint Level 1.

export default function customShadows(mode = "light") {
  const { level1, level2 } = elevation(mode);
  const c = tokens[mode === "dark" ? "dark" : "light"].shadowColor;
  const soft = (a) => `rgba(${c}, ${a})`;
  const glow = (hex) => `0 4px 12px 0 ${hex}3d`; // 24% alpha
  return {
    z1: `0 1px 2px 0 ${soft(0.12)}`,
    z4: `0 4px 8px 0 ${soft(0.12)}`,
    z8: `0 8px 16px 0 ${soft(0.12)}`,
    z12: `0 12px 24px -4px ${soft(0.12)}`,
    z16: `0 16px 32px -4px ${soft(0.12)}`,
    z20: `0 20px 40px -4px ${soft(0.14)}`,
    z24: `0 24px 48px 0 ${soft(0.16)}`,
    //
    primary: glow(teal.main),
    info: glow("#0369a1"),
    secondary: glow("#f59e0b"),
    success: glow("#15803d"),
    warning: glow("#b45309"),
    error: glow("#dc2626"),
    //
    card: level1,
    dialog: level2,
    dropdown: level2,
  };
}
