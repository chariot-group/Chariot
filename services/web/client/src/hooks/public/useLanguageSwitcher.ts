import { locales, type Locale } from "@/i18n/request";
import { saveStoredLocale } from "@/hooks/public/useLocalPreference";
import { useLocale } from "next-intl";
import { usePathname, useRouter } from "next/navigation";
import { translatePublicPath } from "@/lib/public/publicRoutes";

export function useLanguageSwitcher() {
  const locale = useLocale() as Locale;
  const pathname = usePathname();
  const router = useRouter();

  function switchLocale(targetLocale: Locale) {
    if (!locales.includes(targetLocale) || targetLocale === locale) return;

    // The page's own hreflang alternate knows its translated slugs; otherwise translate the path here
    // (FR-public-site — SEO pages).
    const alternate = document.querySelector<HTMLLinkElement>(
      `link[rel="alternate"][hreflang="${targetLocale}"]`,
    )?.href;
    const nextPath = alternate ? new URL(alternate).pathname : translatePublicPath(pathname, targetLocale);

    saveStoredLocale(targetLocale);
    router.push(nextPath);
  }

  return {
    locale,
    switchLocale,
  };
}
