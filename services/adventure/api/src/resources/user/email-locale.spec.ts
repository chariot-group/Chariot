import {
  parseEmailLocale,
  resolveEmailLocale,
} from '@/resources/user/email-locale';

// @see FR-user-email-verification: E-mail language
describe('email locale', () => {
  it('nominal: the account language wins over registration and site languages', () => {
    expect(
      resolveEmailLocale({
        accountLocale: 'fr',
        registrationLocale: ['es'],
        siteLocale: 'en',
      }),
    ).toBe('fr');
  });

  it('edge: no account language → registration language, else site language', () => {
    expect(
      resolveEmailLocale({ registrationLocale: ['es'], siteLocale: 'fr' }),
    ).toBe('es');
    expect(
      resolveEmailLocale({ accountLocale: null, siteLocale: 'fr-FR,fr;q=0.9' }),
    ).toBe('fr');
  });

  it('failure: unsupported or missing values resolve to nothing (realm default)', () => {
    expect(parseEmailLocale('de-DE,de;q=0.9')).toBeNull();
    expect(parseEmailLocale('')).toBeNull();
    expect(resolveEmailLocale({})).toBeNull();
  });
});
