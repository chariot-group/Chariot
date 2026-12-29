import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import EmailVerificationStep from "@/components/account-gate/EmailVerificationStep";
import type { User } from "@/types/user";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string, values?: Record<string, unknown>) =>
    values ? `${key}:${JSON.stringify(values)}` : key,
}));

vi.mock("@/services/UserService", () => ({
  default: { getCurrentUser: vi.fn(), sendVerificationEmail: vi.fn(), updateCurrentUser: vi.fn() },
}));

// @see FR-user-email-verification
const user: User = {
  keycloakId: "abc-123",
  email: "player@example.com",
  username: "adventurer",
  firstName: "Jean",
  lastName: "Dupont",
  balance: 0,
  history: [],
  accountStatus: { invalidFields: [], emailVerified: false, verificationEmailSentAt: null },
};

const withSentAt = (sentAt: string): User => ({
  ...user,
  accountStatus: { invalidFields: [], emailVerified: false, verificationEmailSentAt: sentAt },
});

const render = (value: User) => renderToStaticMarkup(<EmailVerificationStep user={value} onSaved={vi.fn()} />);

describe("EmailVerificationStep", () => {
  it("nominal: no mail sent yet, the address sits in a disabled field with an edit button and « send »", () => {
    const html = render(user);

    expect(html).toContain(">address<");
    expect(html).toMatch(/<input[^>]*disabled=""[^>]*value="player@example.com"|<input[^>]*value="player@example.com"[^>]*disabled=""/);
    expect(html).toContain('aria-label="editAddress"');
    expect(html).toContain(">send<");
    expect(html).not.toContain(">resend<");
    expect(html).not.toContain("checkVerified");
  });

  it("edge: a mail that just left shows « sent to » and a disabled resend button carrying the countdown", () => {
    const html = render(withSentAt(new Date().toISOString()));

    expect(html).toContain(">sentTo<");
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*><span class="truncate">resendIn:\{&quot;seconds&quot;:(60|59)\}<\/span><\/button>/);
    expect(html).not.toContain("account-gate-email-cooldown");
    expect(html).not.toContain(">cooldown");
  });

  it("edge: an old send date is not presented as a pending mail: « send me » again", () => {
    const html = render(withSentAt(new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString()));

    expect(html).toContain(">address<");
    expect(html).toContain(">send<");
    expect(html).not.toContain(">resend<");
  });

  it("failure: feedback goes through a polite live region, empty until something happens", () => {
    const html = render(user);

    expect(html).toMatch(/<p role="status" aria-live="polite"[^>]*><\/p>/);
  });
});
