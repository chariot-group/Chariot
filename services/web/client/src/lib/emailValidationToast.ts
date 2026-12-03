/**
 * Toast shown once an e-mail address is validated: on landing from the mail link (marker added to
 * the URL by the Keycloak theme) or when the account gate releases in the tab that waited.
 * @see FR-user-email-verification: Link landing
 */

/** Query parameter the Keycloak `info.ftl` page appends when redirecting to Chariot. */
export const EMAIL_VALIDATED_PARAM = "emailValidated";

/** Set when the address is changed through the gate; read back to word the toast. */
const EMAIL_CHANGED_KEY = "chariot_email_changed_at";

/** An address change older than the mail link lifetime no longer explains a validation. */
const EMAIL_CHANGE_MAX_AGE_MS = 24 * 60 * 60 * 1000;

export type EmailValidationToastKey = "validated" | "changedAndValidated";

/** True when the URL carries the landing marker with its only accepted value. */
export function hasEmailValidatedMarker(searchParams: URLSearchParams): boolean {
  return searchParams.get(EMAIL_VALIDATED_PARAM) === "1";
}

/**
 * API flag of the first connection of an account already validated: the registration was completed
 * in this browser, so no landing marker reached the URL.
 */
export function isFirstConnectionJustValidated(
  user: { accountStatus?: { justValidated?: boolean } } | null | undefined,
): boolean {
  return user?.accountStatus?.justValidated === true;
}

/** Same URL without the landing marker, so a reload or a shared link shows no second toast. */
export function stripEmailValidatedMarker(pathname: string, searchParams: URLSearchParams): string {
  const params = new URLSearchParams(searchParams.toString());
  params.delete(EMAIL_VALIDATED_PARAM);
  const query = params.toString();
  return `${pathname}${query ? `?${query}` : ""}`;
}

/** Remembers that the address was just changed in this browser. Storage failures are ignored. */
export function markEmailChanged(now: number = Date.now()): void {
  try {
    window.localStorage.setItem(EMAIL_CHANGED_KEY, String(now));
  } catch {
    // Private mode or blocked storage: the toast falls back to « validated ».
  }
}

/**
 * Toast wording for a validation, consuming the « changed » mark so it words one toast only.
 */
export function consumeEmailValidationToastKey(now: number = Date.now()): EmailValidationToastKey {
  try {
    const raw = window.localStorage.getItem(EMAIL_CHANGED_KEY);
    if (raw === null) return "validated";
    window.localStorage.removeItem(EMAIL_CHANGED_KEY);
    const changedAt = Number(raw);
    return Number.isFinite(changedAt) && now - changedAt >= 0 && now - changedAt <= EMAIL_CHANGE_MAX_AGE_MS
      ? "changedAndValidated"
      : "validated";
  } catch {
    return "validated";
  }
}

/** Stable toast id: a second call for the same validation replaces the toast instead of stacking. */
export const EMAIL_VALIDATED_TOAST_ID = "email-validated";

/** Longer than the default toast: it closes a flow that started in the mailbox. */
export const EMAIL_VALIDATED_TOAST_MS = 5000;
