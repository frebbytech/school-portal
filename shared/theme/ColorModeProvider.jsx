import PropTypes from "prop-types";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { MODES, initialMode, nextMode, writeStoredMode } from "./colorMode";

// ----------------------------------------------------------------------
// Holds the light / dark choice, remembers it, and tells the page (data-theme and color-scheme, so
// scrollbars and form controls match). Use `useColorMode()` to read it or build a toggle.

const ColorModeContext = createContext({ mode: "light", setMode: () => {}, toggleMode: () => {} });

export function useColorMode() {
  return useContext(ColorModeContext);
}

ColorModeProvider.propTypes = {
  children: PropTypes.node,
  defaultMode: PropTypes.oneOf(MODES),
};

export default function ColorModeProvider({ children, defaultMode }) {
  const [mode, setModeState] = useState(() => defaultMode || initialMode());

  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.dataset.theme = mode;
    document.documentElement.style.colorScheme = mode;
  }, [mode]);

  const setMode = useCallback((next) => {
    if (!MODES.includes(next)) return;
    setModeState(next);
    writeStoredMode(next);
  }, []);

  const toggleMode = useCallback(() => setMode(nextMode(mode)), [mode, setMode]);

  const value = useMemo(() => ({ mode, setMode, toggleMode }), [mode, setMode, toggleMode]);

  return <ColorModeContext.Provider value={value}>{children}</ColorModeContext.Provider>;
}
