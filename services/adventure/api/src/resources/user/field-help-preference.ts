import type UserRepresentation from '@keycloak/keycloak-admin-client/lib/defs/userRepresentation';

/**
 * Character sheet field help display preference (FR-character-field-help: Display preference).
 * Mongo is the source of truth; the Keycloak attribute only carries the registration choice to the
 * first connection.
 */
export const FIELD_HELP_ATTRIBUTE = 'showFieldHelp';

/**
 * Registration choice: only an explicit `"false"` turns the help off. A missing or other value
 * (social login, account created in the console) keeps it on, so every user discovers it.
 */
export function readRegistrationFieldHelpChoice(
  keycloakUser: Pick<UserRepresentation, 'attributes'> | null | undefined,
): boolean {
  return keycloakUser?.attributes?.[FIELD_HELP_ATTRIBUTE]?.[0] !== 'false';
}

/** Stored value read for the API: accounts created before the preference existed are on. */
export function resolveShowFieldHelp(
  stored: boolean | null | undefined,
): boolean {
  return stored !== false;
}
