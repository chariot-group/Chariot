import type { PersonNameField, UpdateUserDto, User } from "@/types/user";
import { cleanPersonName } from "@/lib/personName";

/**
 * Steps of the blocking account gate, in display order. The e-mail step joins this list with
 * FR-user-email-verification.
 * @see FR-user-profile-keycloak: Irregular account regularization
 */
export type AccountGateStep = "name" | "email";

/**
 * Unmet gate conditions for the loaded user, names first (Keycloak refuses other updates while
 * names are invalid). Fails open: no user yet, a failed fetch or an API response without status
 * never blocks the application (the API stays the real enforcement).
 * @see FR-user-email-verification
 */
export function getAccountGateSteps(user: User | null | undefined): AccountGateStep[] {
  const steps: AccountGateStep[] = [];
  if (user?.accountStatus?.invalidFields?.length) steps.push("name");
  if (user?.accountStatus?.emailVerified === false) steps.push("email");
  return steps;
}

/**
 * True while flows that must not run behind the gate (release notes, post-login navigation)
 * should wait: the user is not loaded yet, or a gate step is pending. A failed user fetch does
 * not hold them (fail open).
 */
export function isAccountGatePending(user: User | null | undefined, userError: string | null | undefined): boolean {
  if (!user) return !userError;
  return getAccountGateSteps(user).length > 0;
}

/** Seconds left before a new verification e-mail can be requested. */
export function getCooldownSecondsLeft(availableAt: number | null, now: number): number {
  if (availableAt === null) return 0;
  return Math.max(0, Math.ceil((availableAt - now) / 1000));
}

/** A send this recent is a mail the user may be waiting for: the step says « sent » and « Resend ». */
export const RECENT_VERIFICATION_SEND_MS = 60 * 60 * 1000;

/**
 * Whether the last verification mail left recently enough to be presented as sent. An old send date
 * (before a migration, a lost mail) keeps « Send me the validation e-mail ».
 * @see FR-user-email-verification: Existing users on next login
 */
export function isRecentVerificationSend(sentAt: string | null | undefined, now: number): boolean {
  if (!sentAt) return false;
  const sent = new Date(sentAt).getTime();
  return Number.isFinite(sent) && now - sent >= 0 && now - sent < RECENT_VERIFICATION_SEND_MS;
}

/** Same address once trimmed, ignoring case: saving it would change nothing. */
export function isSameEmail(next: string, current: string | null | undefined): boolean {
  return next.trim().toLowerCase() === (current ?? "").trim().toLowerCase();
}

/**
 * Message key (ProfilePage.editProfile) for a failed address change: a duplicate address gets its
 * own message, anything else the generic one.
 * @see FR-user-email-verification: Address shown once, editable in place
 */
export function getEmailChangeErrorKey(error: unknown): "emailAlreadyInUse" | "errorMessage" {
  return error instanceof Error && /already|in use/i.test(error.message) ? "emailAlreadyInUse" : "errorMessage";
}

/** Offending name fields, in form order. */
export function getInvalidNameFields(user: User | null | undefined): PersonNameField[] {
  const invalid = user?.accountStatus?.invalidFields ?? [];
  return (["firstName", "lastName"] as const).filter((field) => invalid.includes(field));
}

/** Payload of the name step: only the corrected fields, cleaned (the API normalizes the case). */
export function buildNameCorrection(
  values: Partial<Record<PersonNameField, string>>,
  fields: PersonNameField[],
): UpdateUserDto {
  const payload: UpdateUserDto = {};
  for (const field of fields) payload[field] = cleanPersonName(values[field] ?? "");
  return payload;
}
