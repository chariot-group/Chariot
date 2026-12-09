import UserRepresentation from '@keycloak/keycloak-admin-client/lib/defs/userRepresentation';
import { computeAccountStatus } from '@/resources/user/dto/sub/account-status.dto';

/**
 * One-off migration: no existing address is trusted because it was already stored, so every
 * existing account goes back to `unverified`. No e-mail is sent: users get the gate step at their
 * next login and ask for the link themselves.
 * @see FR-user-email-verification
 */
export type EmailResetStatus =
  /** Verified today: reset to unverified. */
  | 'reset'
  /** Already unverified: nothing to do. */
  | 'unverified'
  /** Irregular names: Keycloak refuses any update, the reset happens when the names are fixed. */
  | 'deferred'
  /** Service account: excluded from the gate. */
  | 'skipped';

export function planEmailVerificationReset(
  user: UserRepresentation,
): EmailResetStatus {
  if (user.serviceAccountClientId) return 'skipped';
  if (user.emailVerified !== true) return 'unverified';
  if (computeAccountStatus(user).invalidFields.length > 0) return 'deferred';
  return 'reset';
}

export interface EmailResetDeps {
  listUsers: (first: number, max: number) => Promise<UserRepresentation[]>;
  updateUser: (
    keycloakId: string,
    changes: { emailVerified: boolean },
  ) => Promise<void>;
}

export interface EmailResetResult {
  counts: Record<EmailResetStatus | 'total' | 'applied', number>;
  failed: { keycloakId: string; error: string }[];
}

export async function runEmailVerificationReset(
  deps: EmailResetDeps,
  options: { apply: boolean; pageSize?: number },
): Promise<EmailResetResult> {
  const pageSize = options.pageSize ?? 100;
  const result: EmailResetResult = {
    counts: {
      total: 0,
      reset: 0,
      unverified: 0,
      deferred: 0,
      skipped: 0,
      applied: 0,
    },
    failed: [],
  };

  // Resetting does not change the listing order (by username), so paging stays stable.
  for (let first = 0; ; first += pageSize) {
    const users = await deps.listUsers(first, pageSize);
    for (const user of users) {
      const status = planEmailVerificationReset(user);
      result.counts.total += 1;
      result.counts[status] += 1;
      if (status !== 'reset' || !options.apply) continue;
      try {
        await deps.updateUser(user.id, { emailVerified: false });
        result.counts.applied += 1;
      } catch (error) {
        result.failed.push({
          keycloakId: user.id,
          error: error instanceof Error ? error.message : String(error),
        });
      }
    }
    if (users.length < pageSize) break;
  }

  return result;
}
