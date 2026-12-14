"use client";

import { useEffect } from "react";
import { PREFERS_LIGHT_QUERY, THEME_STORAGE_KEY, applyStoredTheme } from "@/lib/theme";

/**
 * Keeps `data-theme` in step after load: OS setting changes (System preference)
 * and preference changes made in another tab. The initial value is set by the inline script.
 */
export default function ThemeSync() {
  useEffect(() => {
    const media = typeof window.matchMedia === "function" ? window.matchMedia(PREFERS_LIGHT_QUERY) : null;
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === THEME_STORAGE_KEY) applyStoredTheme();
    };
    const onSystemChange = () => applyStoredTheme();

    media?.addEventListener("change", onSystemChange);
    window.addEventListener("storage", onStorage);
    return () => {
      media?.removeEventListener("change", onSystemChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  return null;
}
