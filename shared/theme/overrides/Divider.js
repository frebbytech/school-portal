import { tokensFor } from "../tokens";

// ----------------------------------------------------------------------

export default function Divider(theme) {
  const t = tokensFor(theme);
  return {
    MuiDivider: { styleOverrides: { root: { borderColor: t.border } } },
  };
}
