import { createHash, randomBytes } from 'crypto';

/**
 * Link token of a guest sheet: 256 random bits, URL-safe; only its hash is stored.
 * @see FR-character-builder-guest — Guest sheet
 */
export const GUEST_TOKEN_HEADER = 'x-guest-token';

const TOKEN_BYTES = 32;
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

export const createGuestToken = (): string =>
  randomBytes(TOKEN_BYTES).toString('base64url');

export const isGuestTokenFormat = (token: unknown): token is string =>
  typeof token === 'string' && TOKEN_PATTERN.test(token);

export const hashGuestToken = (token: string): string =>
  createHash('sha256').update(token).digest('hex');
