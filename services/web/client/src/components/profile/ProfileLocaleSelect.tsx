"use client";

import { Label } from "@/components/ui/label";
import LocaleSelect from "@/components/LocaleSelect";
import type { Locale } from "@/i18n/request";
import { useTranslations } from "next-intl";

interface ProfileLocaleSelectProps {
  value: Locale;
  onValueChange: (locale: Locale) => void;
  disabled?: boolean;
}

export default function ProfileLocaleSelect({ value, onValueChange, disabled = false }: ProfileLocaleSelectProps) {
  const t = useTranslations("ProfilePage");

  return (
    <div className="flex flex-col gap-2 w-full min-w-0">
      <Label
        htmlFor="profile-locale-select"
        className="text-sm font-medium">
        {t("languagePreference")}
      </Label>
      <LocaleSelect
        id="profile-locale-select"
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
        ariaLabel={t("languagePreferenceAria")}
        className="w-full"
      />
    </div>
  );
}
