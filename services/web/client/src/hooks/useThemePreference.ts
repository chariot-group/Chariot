"use client";

import { useCallback, useEffect, useState } from "react";
import {
  DEFAULT_THEME_PREFERENCE,
  applyStoredTheme,
  readThemePreference,
  writeThemePreference,
  type ThemePreference,
} from "@/lib/theme";

/** Reads and changes the device theme preference (FR-frontend-design, "Color theme"). */
export function useThemePreference(): [ThemePreference, (preference: ThemePreference) => void] {
  // Server render and first client render agree on the default; the stored value is read after mount.
  const [preference, setPreferenceState] = useState<ThemePreference>(DEFAULT_THEME_PREFERENCE);

  useEffect(() => {
    setPreferenceState(readThemePreference());
  }, []);

  const setPreference = useCallback((next: ThemePreference) => {
    setPreferenceState(next);
    writeThemePreference(next);
    applyStoredTheme();
  }, []);

  return [preference, setPreference];
}
