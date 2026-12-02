import { ApiProperty } from '@nestjs/swagger';
import { isValidPersonName } from '@/common/person-name/person-name';

export const PERSON_NAME_FIELDS = ['firstName', 'lastName'] as const;
export type PersonNameField = (typeof PERSON_NAME_FIELDS)[number];

/**
 * Conditions of the account gate, computed server-side from the current
 * Keycloak values (never inferred from the token).
 * @see FR-user-profile-keycloak: Irregular account regularization
 */
export class AccountStatusDto {
  @ApiProperty({
    description:
      'Profile fields that violate the person name rules and must be corrected by the user',
    enum: PERSON_NAME_FIELDS,
    isArray: true,
    example: ['lastName'],
  })
  invalidFields: PersonNameField[];

  @ApiProperty({
    description:
      'Keycloak verification status of the e-mail address (FR-user-email-verification)',
    example: true,
  })
  emailVerified: boolean;

  @ApiProperty({
    description:
      'Last verification e-mail sent (ISO date), for the resend cooldown shown by the gate',
    required: false,
    nullable: true,
    example: '2026-11-26T14:00:00.000Z',
  })
  verificationEmailSentAt?: string | null;

  @ApiProperty({
    description:
      'True only on the first GET /user/me of an account already validated (registration completed in the same browser): the client shows the « validated » toast once (FR-user-email-verification: Link landing)',
    required: false,
  })
  justValidated?: boolean;
}

export function computeAccountStatus(
  keycloakUser: {
    firstName?: string;
    lastName?: string;
    emailVerified?: boolean;
  },
  appUser?: { verificationEmailSentAt?: Date | null },
): AccountStatusDto {
  return {
    verificationEmailSentAt:
      appUser?.verificationEmailSentAt?.toISOString() ?? null,
    invalidFields: PERSON_NAME_FIELDS.filter(
      (field) => !isValidPersonName(keycloakUser[field]),
    ),
    // Only an explicit `true` from Keycloak counts: an address is never trusted by default
    emailVerified: keycloakUser.emailVerified === true,
  };
}
