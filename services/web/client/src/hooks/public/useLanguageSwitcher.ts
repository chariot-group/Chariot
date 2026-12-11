import { Locale, locales } from "@/i18n/request";
import { saveStoredLocale } from "@/hooks/public/useLocalPreference";
import { useLocale } from "next-intl";
import { usePathname, useRouter } from "next/navigation";
import { translatePublicPath } from "@/lib/public/publicRoutes";

/** Each language named in its own language, as language menus do (FR-public-site — Language selector). */
export const LANGUAGE_ENDONYMS: Record<Locale, string> = {
  fr: "Français",
  en: "English",
  es: "Español",
};

export function useLanguageSwitcher() {
  const locale = useLocale() as Locale;
  const pathname = usePathname();
  const router = useRouter();

  function switchLocale(nextLocale: string) {
    if (!locales.includes(nextLocale as Locale)) return;

    const targetLocale = nextLocale as Locale;

    if (targetLocale === locale) return;

    // The page's own hreflang alternate knows its translated slugs; otherwise translate the path here
    // (FR-public-site — SEO pages).
    const alternate = document.querySelector<HTMLLinkElement>(
      `link[rel="alternate"][hreflang="${targetLocale}"]`,
    )?.href;
    const nextPath = alternate ? new URL(alternate).pathname : translatePublicPath(pathname, targetLocale);

    saveStoredLocale(targetLocale);
    router.push(nextPath);
  }

  const languageOptions = locales.map((loc) => ({ value: loc, label: LANGUAGE_ENDONYMS[loc] }));

  return {
    locale,
    languageOptions,
    switchLocale,
  };
}
