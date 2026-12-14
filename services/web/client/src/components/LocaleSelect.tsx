"use client";

import { useTranslations } from "next-intl";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { locales, type Locale } from "@/i18n/request";
import { cn } from "@/lib/utils";

/** Message keys of the language names, flag included (`ProfilePage.languages.*`). */
const LOCALE_LABEL_KEYS: Record<Locale, "languages.fr" | "languages.en" | "languages.es"> = {
  fr: "languages.fr",
  en: "languages.en",
  es: "languages.es",
};

export interface LocaleSelectProps {
  value: Locale;
  onValueChange: (locale: Locale) => void;
  /** Accessible name of the trigger. */
  ariaLabel: string;
  id?: string;
  disabled?: boolean;
  className?: string;
}

/**
 * Language select of Chariot (flag + language name), shared by the profile preferences and the public header so both
 * look the same. Needs the `ProfilePage.languages` messages.
 * @see FR-public-site — Language selector
 */
export default function LocaleSelect({
  value,
  onValueChange,
  ariaLabel,
  id,
  disabled = false,
  className,
}: LocaleSelectProps) {
  const t = useTranslations("ProfilePage");

  return (
    <Select
      value={value}
      onValueChange={(newLocale) => onValueChange(newLocale as Locale)}
      disabled={disabled}>
      <SelectTrigger
        id={id}
        className={cn("shrink-0", className)}
        aria-label={ariaLabel}>
        <SelectValue>{t(LOCALE_LABEL_KEYS[value])}</SelectValue>
      </SelectTrigger>
      <SelectContent position="popper">
        {locales.map((locale) => (
          <SelectItem
            key={locale}
            value={locale}>
            {t(LOCALE_LABEL_KEYS[locale])}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
