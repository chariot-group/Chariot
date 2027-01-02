/**
 * Languages supported by Chariot (FR-profile-language-preference), aligned with the web client
 * (`src/i18n/request.ts`) and the Keycloak realm. `pt` is Brazilian Portuguese.
 */
export const SUPPORTED_LOCALES = ['fr', 'en', 'es', 'de', 'pt', 'it'] as const;
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];
