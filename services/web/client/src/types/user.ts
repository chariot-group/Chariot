import type { Locale } from "@/i18n/request";

export interface User {
    keycloakId: string;
    email: string;
    username: string;
    firstName?: string;
    lastName?: string;
    avatar?: string;
    balance: number;
    history: History[];
    preferredLocale?: Locale;
    preferredMeasurementUnit?: 'metric' | 'imperial';
    showBothUnits?: boolean;
    /** Newsletter consent, recorded server-side (FR-profile-gdpr). */
    newsletterOptIn?: boolean;
    /** Date of the last consent change (ISO), null if never opted in. */
    newsletterConsentAt?: string | null;
    /** Character sheet field help shown (FR-character-field-help); missing means on. */
    showFieldHelp?: boolean;
    /** Account gate conditions computed by the API (FR-user-profile-keycloak). */
    accountStatus?: AccountStatus;
}

export type PersonNameField = 'firstName' | 'lastName';

export interface AccountStatus {
    /** Name fields that violate the person name rules and block the account. */
    invalidFields: PersonNameField[];
    /** Keycloak e-mail verification status (FR-user-email-verification). */
    emailVerified?: boolean;
    /** Last verification e-mail sent (ISO date), drives the resend cooldown. */
    verificationEmailSentAt?: string | null;
    /** First connection of an account already validated: show the « validated » toast once. */
    justValidated?: boolean;
}

export type VerificationEmailOutcome =
    | { status: 'sent'; retryAfterSeconds: number }
    | { status: 'cooldown'; retryAfterSeconds: number }
    | { status: 'alreadyVerified' }
    | { status: 'failed' };

export interface History {
    date: Date;
    campaignName: string;
    value: number;
}

export interface UpdateUserDto {
    firstName?: string;
    lastName?: string;
    email?: string;
    preferredLocale?: Locale;
    preferredMeasurementUnit?: 'metric' | 'imperial';
    showBothUnits?: boolean;
    showFieldHelp?: boolean;
}

export interface UserState {
    user: User | null;
    loading: boolean;
    error: string | null;
    lastFetch: number | null;
}

export interface PasswordChangeDto {
    currentPassword: string;
    newPassword: string;
}
