# E-mail Verification Reset Script

One-off migration of **FR-user-email-verification**: no existing address is trusted because it was already stored, so every existing account goes back to `unverified`. Users then get the « E-mail » step of the account gate at their next login and ask for the verification link themselves.

Source: `services/adventure/api/src/scripts/email-verification-reset/`

## What it does

The script reads every user of the Keycloak realm (paginated, 100 per page) and classifies each account:

| Status       | Meaning                                         | Action with `--apply`                        |
| ------------ | ----------------------------------------------- | -------------------------------------------- |
| `reset`      | E-mail verified today                           | Set to unverified                            |
| `unverified` | Already unverified                              | None                                         |
| `deferred`   | Irregular names (FR-user-profile-keycloak)      | None now, see below                          |
| `skipped`    | Service account                                 | None                                         |

- **No e-mail is sent** by the script.
- **Deferred accounts**: Keycloak refuses any update of a user whose names are invalid, so the script cannot reach them. The Adventure API resets their status in the same update that fixes the names through the gate, so they still end up unverified.
- One failed update does not stop the run. Failures are logged by user id, and the process exits with code `1`.
- The script is idempotent: a second run reports `to reset: 0`.
- The output holds counts and user ids only, no personal data.

## Run in development

```bash
docker exec chariot-adventure npm run users:email-verification-reset
```

```bash
docker exec chariot-adventure npm run users:email-verification-reset -- --apply
```

## Run in production

On the server, the image provides the command directly: `docker exec chariot-adventure-integ users-email-verification-reset` (add `--apply` to reset). Shortcut from a repository checkout: `make users-email-verification-reset ENV=integ` (dry run), then `make users-email-verification-reset ENV=integ ARGS=--apply`.

The production image has no `npm` nor `ts-node`: run the compiled script with `node`.

```bash
docker exec <adventure-container> node dist/scripts/email-verification-reset/run-email-verification-reset.js
```

```bash
docker exec <adventure-container> node dist/scripts/email-verification-reset/run-email-verification-reset.js --apply
```

## Rollout order

1. Deploy the release (API gate, web client, Keycloak theme) and check that the realm SMTP configuration sends mail.
2. Run the script in dry run, then with `--apply`.
3. Tokens issued before the reset still carry `email_verified: true` until they are refreshed (a few minutes at most), after which the API returns `403 EMAIL_NOT_VERIFIED` and the web client shows the gate.
