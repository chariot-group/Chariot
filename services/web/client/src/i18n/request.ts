import { getRequestConfig } from "next-intl/server";
import { notFound } from "next/navigation";

// Supported application locales (FR-profile-language-preference). `pt` is Brazilian Portuguese.
export const locales = ["fr", "en", "es", "de", "pt", "it"] as const;
export type Locale = (typeof locales)[number];

/** Regional format of the dates in each locale. */
export const LOCALE_REGIONS: Record<Locale, string> = {
    fr: "fr-FR",
    en: "en-US",
    es: "es-ES",
    de: "de-DE",
    pt: "pt-BR",
    it: "it-IT",
};

// Default locale
export const defaultLocale: Locale = "en";

export default getRequestConfig(async ({ requestLocale }) => {
    // Get locale from request parameters
    const locale = await requestLocale;

    // Validate that locale is supported
    if (!locale || !locales.includes(locale as Locale)) {
        notFound();
    }

    return {
        locale,
        messages: (await import(`../../messages/${locale}.json`)).default,
    };
});
