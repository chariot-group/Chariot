"use client";

import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useThemePreference } from "@/hooks/useThemePreference";
import { THEME_PREFERENCES, type ThemePreference } from "@/lib/theme";
import { useTranslations } from "next-intl";

const THEME_LABEL_KEYS: Record<ThemePreference, "themes.dark" | "themes.light" | "themes.system"> = {
  dark: "themes.dark",
  light: "themes.light",
  system: "themes.system",
};

/** Device theme choice: Dark / Light / System, applied immediately (FR-frontend-design, "Color theme"). */
export default function ProfileThemeSelect() {
  const t = useTranslations("ProfilePage");
  const [preference, setPreference] = useThemePreference();

  return (
    <div className="flex flex-col gap-2 w-full min-w-0">
      <Label
        htmlFor="profile-theme-select"
        className="text-sm font-medium">
        {t("themePreference")}
      </Label>
      <Select
        value={preference}
        onValueChange={(value) => setPreference(value as ThemePreference)}>
        <SelectTrigger
          id="profile-theme-select"
          className="w-full shrink-0"
          aria-label={t("themePreferenceAria")}>
          <SelectValue>{t(THEME_LABEL_KEYS[preference])}</SelectValue>
        </SelectTrigger>
        <SelectContent position="popper">
          {THEME_PREFERENCES.map((theme) => (
            <SelectItem
              key={theme}
              value={theme}>
              {t(THEME_LABEL_KEYS[theme])}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
