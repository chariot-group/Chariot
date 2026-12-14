import { SetMetadata } from '@nestjs/common';

export const ALLOW_UNVERIFIED_EMAIL_KEY = 'allowUnverifiedEmail';

/**
 * Marks an endpoint the account gate needs (read/update own profile, send the verification
 * e-mail): it stays reachable while the user's e-mail is unverified.
 * @see FR-user-email-verification
 */
export const AllowUnverifiedEmail = () =>
  SetMetadata(ALLOW_UNVERIFIED_EMAIL_KEY, true);
