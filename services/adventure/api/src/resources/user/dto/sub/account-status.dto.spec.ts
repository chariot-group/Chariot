import { computeAccountStatus } from '@/resources/user/dto/sub/account-status.dto';

// @see FR-user-profile-keycloak: Irregular account regularization
// @see FR-user-email-verification
describe('computeAccountStatus', () => {
  it('nominal: a regular, verified account has no gate condition', () => {
    expect(
      computeAccountStatus({
        firstName: 'Jean-Pierre',
        lastName: "O'Neil",
        emailVerified: true,
      }),
    ).toEqual({
      invalidFields: [],
      emailVerified: true,
      verificationEmailSentAt: null,
    });
  });

  it('nominal: exposes the last verification e-mail date', () => {
    expect(
      computeAccountStatus(
        { firstName: 'Jean', lastName: 'Dupont' },
        { verificationEmailSentAt: new Date('2026-11-26T14:00:00.000Z') },
      ).verificationEmailSentAt,
    ).toBe('2026-11-26T14:00:00.000Z');
  });

  it('edge: valid names that only need case or spacing cleanup are not irregular', () => {
    expect(
      computeAccountStatus({ firstName: '  JEAN  ', lastName: 'li' })
        .invalidFields,
    ).toEqual([]);
  });

  it('edge: lists only the offending field', () => {
    expect(
      computeAccountStatus({ firstName: 'Jean', lastName: '1' }).invalidFields,
    ).toEqual(['lastName']);
  });

  it('edge: an unknown verification status counts as unverified', () => {
    expect(
      computeAccountStatus({ firstName: 'Jean', lastName: 'Dupont' })
        .emailVerified,
    ).toBe(false);
  });

  it('failure: missing or empty names are irregular', () => {
    expect(computeAccountStatus({ lastName: '   ' }).invalidFields).toEqual([
      'firstName',
      'lastName',
    ]);
  });
});
