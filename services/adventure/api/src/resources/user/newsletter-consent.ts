import type UserRepresentation from '@keycloak/keycloak-admin-client/lib/defs/userRepresentation';

/**
 * Newsletter consent (FR-profile-gdpr: Newsletter consent). Mongo is the source of truth; the
 * Keycloak attribute only carries the registration choice to the first connection.
 */
export interface NewsletterConsent {
  newsletterOptIn: boolean;
  newsletterConsentAt: Date | null;
}

/** Keycloak user attribute set by the registration checkbox (absent when unchecked). */
export const NEWSLETTER_ATTRIBUTE = 'newsletterOptIn';

/** Registration choice: only an explicit `"true"` opts in, never a missing or other value. */
export function readRegistrationNewsletterChoice(
  keycloakUser: Pick<UserRepresentation, 'attributes'> | null | undefined,
): boolean {
  return keycloakUser?.attributes?.[NEWSLETTER_ATTRIBUTE]?.[0] === 'true';
}

/** Consent recorded for a new account: dated only when the user opted in. */
export function initialNewsletterConsent(
  optIn: boolean,
  now: Date = new Date(),
): NewsletterConsent {
  return { newsletterOptIn: optIn, newsletterConsentAt: optIn ? now : null };
}

/**
 * Consent after a profile change: any change of value is dated, an unchanged value keeps its date
 * (re-sending the same choice is not a new consent).
 */
export function nextNewsletterConsent(
  current: Partial<NewsletterConsent>,
  requested: boolean,
  now: Date = new Date(),
): NewsletterConsent {
  const optIn = current.newsletterOptIn === true;
  if (optIn === requested) {
    return {
      newsletterOptIn: optIn,
      newsletterConsentAt: current.newsletterConsentAt ?? null,
    };
  }
  return { newsletterOptIn: requested, newsletterConsentAt: now };
}
