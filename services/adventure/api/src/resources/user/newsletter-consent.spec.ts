import {
  initialNewsletterConsent,
  nextNewsletterConsent,
  parseUnsubscribeFeedback,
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

// @see FR-profile-gdpr: Newsletter consent (opt-out reasons)
describe('parseUnsubscribeFeedback', () => {
  it('nominal: keeps known reasons, deduplicated, and the trimmed « other » comment', () => {
    expect(
      parseUnsubscribeFeedback({
        optIn: false,
        reasons: ['not-relevant', 'other', 'not-relevant'],
        comment: '  Trop générique ',
      }),
    ).toEqual({
      feedback: {
        reasons: ['not-relevant', 'other'],
        comment: 'Trop générique',
      },
    });
  });

  it('edge: a single reason without comment is a valid opt-out', () => {
    expect(
      parseUnsubscribeFeedback({ optIn: false, reasons: ['too-many-emails'] }),
    ).toEqual({
      feedback: { reasons: ['too-many-emails'], comment: null },
    });
  });

  it.each([
    [{ optIn: false }],
    [{ optIn: false, reasons: [] }],
    [{ optIn: false, reasons: ['spam'] }],
    [{ optIn: false, reasons: ['other'] }],
    [{ optIn: false, reasons: ['other'], comment: '   ' }],
    [{ optIn: false, reasons: ['not-relevant'], comment: 'texte' }],
    [{ optIn: false, reasons: ['other'], comment: 'a'.repeat(501) }],
    [{ optIn: true, reasons: ['other'], comment: 'texte' }],
  ])('failure: refuses %j', (request) => {
    expect(parseUnsubscribeFeedback(request)).toHaveProperty('error');
  });
});
