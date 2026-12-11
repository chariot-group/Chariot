interface LogoutEscapeState {
  /** Keycloak reports a session. */
  authenticated: boolean;
  /** Initialization is done and no session was found (redirect to the SSO login page under way). */
  knownSignedOut: boolean;
  /** Hint cookie of FR-public-site (`chariot_signed_in`) read on the client. */
  signedInHint: boolean;
}

/**
 * Whether the auth skeleton offers the « log out » escape hatch: only to a user who is,
 * or is presumed (hint cookie during initialization), signed in.
 * @see FR-auth-loading-skeleton (Escape hatch)
 */
export function shouldOfferLogoutEscape({ authenticated, knownSignedOut, signedInHint }: LogoutEscapeState): boolean {
  if (authenticated) return true;
  if (knownSignedOut) return false;
  return signedInHint;
}
