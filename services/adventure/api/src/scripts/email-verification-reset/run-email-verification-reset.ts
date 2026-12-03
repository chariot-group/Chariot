/**
 * Usage (inside the adventure API container):
 *   npm run users:email-verification-reset              # dry run, counts only
 *   npm run users:email-verification-reset -- --apply   # resets verified accounts
 * Sends no e-mail. Output holds counts and ids only (no personal data).
 * @see FR-user-email-verification
 */
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { config } from 'dotenv';
import { KeycloakService } from '@/resources/user/keycloak.service';
import { runEmailVerificationReset } from '@/scripts/email-verification-reset/email-verification-reset';

config();

const CONTEXT = 'EMAIL_VERIFICATION_RESET';

async function main() {
  const apply = process.argv.slice(2).includes('--apply');
  Logger.log(apply ? 'Mode: APPLY' : 'Mode: DRY RUN (no change)', CONTEXT);

  const keycloak = new KeycloakService(new ConfigService());
  const { counts, failed } = await runEmailVerificationReset(
    {
      listUsers: (first, max) => keycloak.listUsers(first, max),
      updateUser: (id, changes) => keycloak.updateUser(id, changes),
    },
    { apply },
  );

  Logger.log(
    `Users: ${counts.total} | to reset: ${counts.reset} | already unverified: ${counts.unverified} | deferred (irregular names): ${counts.deferred} | skipped: ${counts.skipped}`,
    CONTEXT,
  );
  if (apply) Logger.log(`Reset: ${counts.applied}`, CONTEXT);
  for (const { keycloakId, error } of failed) {
    Logger.warn(`Reset failed for user #${keycloakId}: ${error}`, CONTEXT);
  }

  if (failed.length > 0) process.exitCode = 1;
}

main().catch((error) => {
  Logger.error(error instanceof Error ? error.stack : String(error), CONTEXT);
  process.exit(1);
});
