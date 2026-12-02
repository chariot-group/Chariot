import {
  initialNewsletterConsent,
  nextNewsletterConsent,
  readRegistrationNewsletterChoice,
} from '@/resources/user/newsletter-consent';

// @see FR-profile-gdpr: Newsletter consent
describe('newsletter consent', () => {
  const now = new Date('2026-12-01T12:00:00Z');
  const earlier = new Date('2026-11-01T12:00:00Z');

  it('nominal: a ticked registration box opts in, dated', () => {
    expect(
      readRegistrationNewsletterChoice({
        attributes: { newsletterOptIn: ['true'] },
      }),
    ).toBe(true);
    expect(initialNewsletterConsent(true, now)).toEqual({
      newsletterOptIn: true,
      newsletterConsentAt: now,
    });
  });

  it('edge: an untouched box (no attribute) or any other value never opts in, with no date', () => {
    expect(readRegistrationNewsletterChoice({ attributes: {} })).toBe(false);
    expect(readRegistrationNewsletterChoice({})).toBe(false);
    expect(readRegistrationNewsletterChoice(null)).toBe(false);
    expect(
      readRegistrationNewsletterChoice({
        attributes: { newsletterOptIn: ['on'] },
      }),
    ).toBe(false);
    expect(initialNewsletterConsent(false, now)).toEqual({
      newsletterOptIn: false,
      newsletterConsentAt: null,
    });
  });

  it('nominal: opting out from the profile is dated', () => {
    expect(
      nextNewsletterConsent(
        { newsletterOptIn: true, newsletterConsentAt: earlier },
        false,
        now,
      ),
    ).toEqual({ newsletterOptIn: false, newsletterConsentAt: now });
  });

  it('edge: an unchanged value keeps its date; an existing user without fields reads as out', () => {
    expect(
      nextNewsletterConsent(
        { newsletterOptIn: true, newsletterConsentAt: earlier },
        true,
        now,
      ),
    ).toEqual({ newsletterOptIn: true, newsletterConsentAt: earlier });
    expect(nextNewsletterConsent({}, false, now)).toEqual({
      newsletterOptIn: false,
      newsletterConsentAt: null,
    });
    expect(nextNewsletterConsent({}, true, now)).toEqual({
      newsletterOptIn: true,
      newsletterConsentAt: now,
    });
  });
});
