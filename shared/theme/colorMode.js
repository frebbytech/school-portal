// Light / dark mode choice, kept as small pure functions so they can be tested without a browser.
// Storage can be blocked (private windows, blocked site data), so every access is in try/catch and
// the app works without it.

export const STORAGE_KEY = "school-portal-color-mode";
export const MODES = ["light", "dark"];

export function getStorage() {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function readStoredMode(storage = getStorage()) {
  try {
    const value = storage ? storage.getItem(STORAGE_KEY) : null;
    return MODES.includes(value) ? value : null;
  } catch {
    return null;
  }
}

export function writeStoredMode(mode, storage = getStorage()) {
  try {
    if (!storage || !MODES.includes(mode)) return false;
    storage.setItem(STORAGE_KEY, mode);
    return true;
  } catch {
    return false;
  }
}

// What the device prefers. Not used as the default yet: until every screen has been checked in dark
// mode, a first visit starts in light and the person chooses dark with the toggle.
export function systemMode(win = typeof window !== "undefined" ? window : undefined) {
  try {
    return win && win.matchMedia && win.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  } catch {
    return "light";
  }
}

export function initialMode(storage = getStorage()) {
  return readStoredMode(storage) || "light";
}

export function nextMode(mode) {
  return mode === "dark" ? "light" : "dark";
}
