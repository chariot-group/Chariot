import { afterEach, describe, expect, it, vi } from "vitest";
import {
  THEME_INIT_SCRIPT,
  THEME_STORAGE_KEY,
  applyStoredTheme,
  parseThemePreference,
  readAppliedTheme,
  readThemePreference,
  resolveTheme,
  writeThemePreference,
} from "@/lib/theme";

function stubBrowser({ stored = null as string | null, prefersLight = false, storageThrows = false } = {}) {
  const store = new Map<string, string>(stored === null ? [] : [[THEME_STORAGE_KEY, stored]]);
  const localStorage = {
    getItem: vi.fn((key: string) => {
      if (storageThrows) throw new Error("SecurityError");
      return store.get(key) ?? null;
    }),
    setItem: vi.fn((key: string, value: string) => {
      if (storageThrows) throw new Error("QuotaExceededError");
      store.set(key, value);
    }),
  };
  const documentElement = { dataset: {} as Record<string, string> };
  const matchMedia = vi.fn(() => ({ matches: prefersLight }));
  vi.stubGlobal("window", { localStorage, matchMedia });
  vi.stubGlobal("localStorage", localStorage);
  vi.stubGlobal("document", { documentElement });
  return { store, documentElement };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("theme preference (FR-frontend-design, Color theme)", () => {
  it("nominal: a stored Light preference is read and applied", () => {
    const { documentElement } = stubBrowser({ stored: "light" });

    expect(readThemePreference()).toBe("light");
    expect(applyStoredTheme()).toBe("light");
    expect(documentElement.dataset.theme).toBe("light");
  });

  it("defaults to Dark when nothing is stored", () => {
    stubBrowser();

    expect(readThemePreference()).toBe("dark");
  });

  it("edge: an invalid stored value falls back to Dark", () => {
    expect(parseThemePreference("sepia")).toBe("dark");
    expect(parseThemePreference(undefined)).toBe("dark");
  });

  it("edge: System follows prefers-color-scheme", () => {
    expect(resolveTheme("system", true)).toBe("light");
    expect(resolveTheme("system", false)).toBe("dark");
    expect(resolveTheme("dark", true)).toBe("dark");
  });

  it("persists the chosen preference", () => {
    const { store } = stubBrowser();

    writeThemePreference("system");

    expect(store.get(THEME_STORAGE_KEY)).toBe("system");
  });

  it("failure: unavailable localStorage means Dark and writing does not throw", () => {
    stubBrowser({ storageThrows: true });

    expect(readThemePreference()).toBe("dark");
    expect(() => writeThemePreference("light")).not.toThrow();
  });
});

describe("THEME_INIT_SCRIPT (applied before the first paint)", () => {
  const run = () => new Function(THEME_INIT_SCRIPT)();

  it("nominal: sets data-theme from the stored preference", () => {
    const { documentElement } = stubBrowser({ stored: "light" });

    run();

    expect(documentElement.dataset.theme).toBe("light");
  });

  it("edge: resolves System from the OS setting", () => {
    const { documentElement } = stubBrowser({ stored: "system", prefersLight: true });

    run();

    expect(documentElement.dataset.theme).toBe("light");
  });

  it("failure: an invalid value or a storage error never breaks the page", () => {
    const invalid = stubBrowser({ stored: "sepia" });
    run();
    expect(invalid.documentElement.dataset.theme).toBe("dark");

    stubBrowser({ storageThrows: true });
    expect(run).not.toThrow();
  });

  it("readAppliedTheme: the displayed theme drives the PDF export preselection", () => {
    const root = { dataset: { theme: "light" } } as unknown as HTMLElement;
    expect(readAppliedTheme(root)).toBe("light");
    expect(readAppliedTheme({ dataset: {} } as unknown as HTMLElement)).toBe("dark");
  });

  it("failure: readAppliedTheme outside the browser means Dark", () => {
    expect(readAppliedTheme()).toBe("dark");
  });
});
