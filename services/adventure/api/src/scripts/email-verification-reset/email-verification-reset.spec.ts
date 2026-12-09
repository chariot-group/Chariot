import {
  planEmailVerificationReset,
  runEmailVerificationReset,
} from '@/scripts/email-verification-reset/email-verification-reset';

// @see FR-user-email-verification
const user = (id: string, extra: Record<string, unknown> = {}) => ({
  id,
  username: id,
  email: `${id}@example.com`,
  firstName: 'Jean',
  lastName: 'Dupont',
  emailVerified: true,
  ...extra,
});

describe('planEmailVerificationReset', () => {
  it('nominal: a verified regular account is reset', () => {
    expect(planEmailVerificationReset(user('a'))).toBe('reset');
  });

  it('edge: unverified, irregular and service accounts are not updated', () => {
    expect(
      planEmailVerificationReset(user('b', { emailVerified: false })),
    ).toBe('unverified');
    expect(planEmailVerificationReset(user('c', { lastName: '1' }))).toBe(
      'deferred',
    );
    expect(
      planEmailVerificationReset(
        user('d', { serviceAccountClientId: 'chariot-session' }),
      ),
    ).toBe('skipped');
  });
});

describe('runEmailVerificationReset', () => {
  const users = [
    user('a'),
    user('b', { emailVerified: false }),
    user('c', { lastName: '1' }),
  ];
  const deps = () => ({
    listUsers: jest.fn(async (first: number, max: number) =>
      users.slice(first, first + max),
    ),
    updateUser: jest.fn().mockResolvedValue(undefined),
  });

  it('nominal: dry run counts without writing, across pages', async () => {
    const d = deps();

    const result = await runEmailVerificationReset(d, {
      apply: false,
      pageSize: 2,
    });

    expect(d.updateUser).not.toHaveBeenCalled();
    expect(d.listUsers).toHaveBeenCalledTimes(2);
    expect(result.counts).toMatchObject({
      total: 3,
      reset: 1,
      unverified: 1,
      deferred: 1,
      applied: 0,
    });
  });

  it('edge: apply only resets the verified regular accounts', async () => {
    const d = deps();

    const result = await runEmailVerificationReset(d, { apply: true });

    expect(d.updateUser).toHaveBeenCalledTimes(1);
    expect(d.updateUser).toHaveBeenCalledWith('a', { emailVerified: false });
    expect(result.counts.applied).toBe(1);
  });

  it('failure: a failed update is reported and does not stop the run', async () => {
    const d = deps();
    d.updateUser.mockRejectedValueOnce(new Error('Keycloak down'));

    const result = await runEmailVerificationReset(d, { apply: true });

    expect(result.failed).toEqual([
      { keycloakId: 'a', error: 'Keycloak down' },
    ]);
    expect(result.counts.applied).toBe(0);
  });
});
