import { locales, Locale } from "@/i18n/request";

export function scrollToSection(
  section: string,
  behavior: ScrollBehavior = "smooth",
) {
  const el = document.getElementById(section);
  if (el) {
    el.scrollIntoView({ behavior, block: "start" });
  } else {
    const [, maybeLocale] = window.location.pathname.split("/");
    const locale = locales.includes(maybeLocale as Locale)
      ? maybeLocale
      : "fr";

    // Full navigation on purpose: the section lives on the public home page (another root layout).
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = `/${locale}#${section}`;
  }
}
