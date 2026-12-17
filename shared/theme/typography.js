import { fontFamily } from "./tokens";

// ----------------------------------------------------------------------
// Type scale from the design system: Public Sans, compact (14px body), sentence case.
// Page title 24/32 600, card title 20/24 600, body 14/20. Headings are tighter (-0.015em).

export function remToPx(value) {
  return Math.round(parseFloat(value) * 16);
}

// The page's root font size is 14px (see globalStyles), so 1rem is 14px.
export function pxToRem(value) {
  return `${value / 14}rem`;
}

export function responsiveFontSizes({ sm, md, lg }) {
  return {
    "@media (min-width:600px)": { fontSize: pxToRem(sm) },
    "@media (min-width:900px)": { fontSize: pxToRem(md) },
    "@media (min-width:1200px)": { fontSize: pxToRem(lg) },
  };
}

const style = (size, line, weight, letterSpacing = "0em") => ({
  fontWeight: weight,
  fontSize: pxToRem(size),
  lineHeight: `${line}px`,
  letterSpacing,
});

const typography = {
  fontFamily,
  fontWeightLight: 300,
  fontWeightRegular: 400,
  fontWeightMedium: 500,
  fontWeightBold: 700,
  h1: style(32, 40, 700, "-0.02em"),
  h2: style(28, 36, 600, "-0.02em"),
  h3: style(24, 32, 600, "-0.015em"), // page title
  h4: style(20, 24, 600, "-0.015em"), // card title
  h5: style(18, 24, 600, "-0.01em"),
  h6: style(16, 24, 600, "-0.005em"),
  subtitle1: style(16, 24, 600),
  subtitle2: style(14, 20, 600), // body strong
  body1: style(14, 20, 400),
  body2: style(13, 20, 400),
  caption: style(12, 16, 400),
  overline: { ...style(11, 16, 600, "0.02em"), textTransform: "uppercase" },
  button: { ...style(14, 20, 600), textTransform: "none" },
};

export default typography;
