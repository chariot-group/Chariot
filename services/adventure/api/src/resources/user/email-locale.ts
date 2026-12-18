/**
 * Language of the e-mails sent to a user (FR-user-email-verification: E-mail language).
 * Keycloak writes its mails in the account's `locale` attribute, else in the realm default.
 */

export const EMAIL_LOCALES = ['fr', 'en', 'es'] as const;

export type EmailLocale = (typeof EMAIL_LOCALES)[number];

/** Keycloak user attribute holding the language of the account's mails. */
export const KEYCLOAK_LOCALE_ATTRIBUTE = 'locale';

/**
 * Supported locale of a value such as `fr`, `fr-FR` or an `Accept-Language` list
 * (`fr-FR,fr;q=0.9,en;q=0.8`): the first entry decides, nothing when it is not supported.
 */
export function parseEmailLocale(
  value: string | string[] | null | undefined,
): EmailLocale | null {
  const raw = Array.isArray(value) ? value[0] : value;
  const first = raw?.split(',')[0]?.split(';')[0]?.trim().toLowerCase();
  const language = first?.split(/[-_]/)[0];
  return (EMAIL_LOCALES as readonly string[]).includes(language ?? '')
    ? (language as EmailLocale)
    : null;
}

/**
 * Account language, else registration language, else site language at the time of sending.
 * `null` when none is known: Keycloak then uses the realm default.
 */
export function resolveEmailLocale(sources: {
  accountLocale?: string | null;
  registrationLocale?: string | string[] | null;
  siteLocale?: string | string[] | null;
}): EmailLocale | null {
  return (
    parseEmailLocale(sources.accountLocale) ??
    parseEmailLocale(sources.registrationLocale) ??
    parseEmailLocale(sources.siteLocale)
  );
}
