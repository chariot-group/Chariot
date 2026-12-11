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

/** Reasons a user can tick when unsubscribing from the profile (FR-profile-gdpr). */
export const NEWSLETTER_UNSUBSCRIBE_REASONS = [
  'too-many-emails',
  'not-relevant',
  'never-subscribed',
  'no-longer-using',
  'other',
] as const;

export type NewsletterUnsubscribeReason =
  (typeof NEWSLETTER_UNSUBSCRIBE_REASONS)[number];

/** Maximum length of the « Other » comment, after trimming. */
export const NEWSLETTER_COMMENT_MAX_LENGTH = 500;

export interface NewsletterChangeRequest {
  optIn: boolean;
  reasons?: string[];
  comment?: string | null;
}

export interface UnsubscribeFeedback {
  reasons: NewsletterUnsubscribeReason[];
  comment: string | null;
}

/**
 * Checks the opt-out feedback and returns it normalized (deduplicated reasons, trimmed comment),
 * or the reason it is refused. Feedback is only accepted with an opt-out, which needs at least one
 * reason; « other » needs a comment and a comment needs « other ».
 */
export function parseUnsubscribeFeedback(
  request: NewsletterChangeRequest,
): { feedback: UnsubscribeFeedback } | { error: string } {
  const reasons = [...new Set(request.reasons ?? [])];
  const comment = request.comment?.trim() || null;

  if (request.optIn) {
    return reasons.length > 0 || comment
      ? { error: 'Unsubscribe reasons are only accepted when opting out' }
      : { feedback: { reasons: [], comment: null } };
  }
  if (reasons.length === 0) {
    return { error: 'At least one unsubscribe reason is required' };
  }
  const unknown = reasons.filter(
    (reason) =>
      !(NEWSLETTER_UNSUBSCRIBE_REASONS as readonly string[]).includes(reason),
  );
  if (unknown.length > 0) {
    return { error: `Unknown unsubscribe reason: ${unknown.join(', ')}` };
  }
  const hasOther = reasons.includes('other');
  if (hasOther && !comment) {
    return { error: 'The « other » reason requires a comment' };
  }
  if (!hasOther && comment) {
    return { error: 'A comment is only accepted with the « other » reason' };
  }
  if (comment && comment.length > NEWSLETTER_COMMENT_MAX_LENGTH) {
    return {
      error: `The comment must not exceed ${NEWSLETTER_COMMENT_MAX_LENGTH} characters`,
    };
  }
  return {
    feedback: {
      reasons: reasons as NewsletterUnsubscribeReason[],
      comment,
    },
  };
}
