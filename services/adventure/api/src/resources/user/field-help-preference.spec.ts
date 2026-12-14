import {
  readRegistrationFieldHelpChoice,
  resolveShowFieldHelp,
} from '@/resources/user/field-help-preference';

describe('field help preference (FR-character-field-help)', () => {
  it('nominal: a registration with the box checked keeps the help on', () => {
    expect(
      readRegistrationFieldHelpChoice({
        attributes: { showFieldHelp: ['true'] },
      }),
    ).toBe(true);
  });

  it('edge: a missing attribute (social login, console account) keeps the help on', () => {
    expect(readRegistrationFieldHelpChoice({ attributes: {} })).toBe(true);
    expect(readRegistrationFieldHelpChoice(null)).toBe(true);
    expect(resolveShowFieldHelp(undefined)).toBe(true);
    expect(resolveShowFieldHelp(null)).toBe(true);
  });

  it('failure guard: only an explicit "false" turns the help off', () => {
    expect(
      readRegistrationFieldHelpChoice({
        attributes: { showFieldHelp: ['false'] },
      }),
    ).toBe(false);
    expect(resolveShowFieldHelp(false)).toBe(false);
  });
});
