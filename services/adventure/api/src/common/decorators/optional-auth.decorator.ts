import { SetMetadata } from '@nestjs/common';

export const IS_OPTIONAL_AUTH_KEY = 'isOptionalAuth';

/**
 * Route open without an account: a request without `Authorization` header goes through with no `request.user`;
 * a request that sends a token is still verified, so admins keep their extra rights.
 * @see FR-character-builder-guest — Access without an account
 */
export const OptionalAuth = () => SetMetadata(IS_OPTIONAL_AUTH_KEY, true);
