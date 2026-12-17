import { describe, expect, it } from "vitest";
import { STORAGE_KEY, initialMode, nextMode, readStoredMode, systemMode, writeStoredMode } from "@shared/theme/colorMode";

const memory = (seed = {}) => {
  const data = { ...seed };
  return {
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => void (data[k] = String(v)),
    data,
  };
};

const blocked = {
  getItem() {
    throw new Error("blocked");
  },
  setItem() {
    throw new Error("blocked");
  },
};

describe("light / dark mode choice", () => {
  it("reads only a saved light or dark", () => {
    expect(readStoredMode(memory({ [STORAGE_KEY]: "dark" }))).toBe("dark");
    expect(readStoredMode(memory({ [STORAGE_KEY]: "light" }))).toBe("light");
    expect(readStoredMode(memory({ [STORAGE_KEY]: "purple" }))).toBeNull();
    expect(readStoredMode(memory())).toBeNull();
  });

  it("starts in light when nothing is saved, and keeps a saved choice", () => {
    expect(initialMode(memory())).toBe("light");
    expect(initialMode(memory({ [STORAGE_KEY]: "dark" }))).toBe("dark");
  });

  it("writes a valid mode and refuses an invalid one", () => {
    const s = memory();
    expect(writeStoredMode("dark", s)).toBe(true);
    expect(s.data[STORAGE_KEY]).toBe("dark");
    expect(writeStoredMode("sepia", s)).toBe(false);
    expect(s.data[STORAGE_KEY]).toBe("dark");
  });

  it("keeps working when storage is blocked", () => {
    expect(readStoredMode(blocked)).toBeNull();
    expect(writeStoredMode("dark", blocked)).toBe(false);
    expect(initialMode(blocked)).toBe("light");
    expect(readStoredMode(null)).toBeNull();
    expect(writeStoredMode("dark", null)).toBe(false);
  });

  it("flips between the two modes", () => {
    expect(nextMode("light")).toBe("dark");
    expect(nextMode("dark")).toBe("light");
  });

  it("reads the device preference when asked, and falls back to light", () => {
    expect(systemMode({ matchMedia: () => ({ matches: true }) })).toBe("dark");
    expect(systemMode({ matchMedia: () => ({ matches: false }) })).toBe("light");
    expect(systemMode({})).toBe("light");
    expect(systemMode({ matchMedia: () => { throw new Error("no"); } })).toBe("light");
  });
});
