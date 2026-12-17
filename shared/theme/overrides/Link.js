import { tokensFor } from "../tokens";

// ----------------------------------------------------------------------
// Links use the readable teal (5:1 on white); the brand teal is only 3.2:1.

export default function Link(theme) {
  const t = tokensFor(theme);
  return {
    MuiLink: {
      defaultProps: { color: t.accentText, underline: "hover" },
    },
  };
}
