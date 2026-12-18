import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ProfileNewsletterSwitch from "@/components/profile/ProfileNewsletterSwitch";
import ProfilePreferencesSection from "@/components/profile/ProfilePreferencesSection";

const state = vi.hoisted(() => ({ user: { user: null as Record<string, unknown> | null } }));

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("next/navigation", () => ({ usePathname: () => "/fr/profile", useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/hooks/useToast", () => ({ useToast: () => ({ success: vi.fn(), error: vi.fn() }) }));
vi.mock("@/services/UserService", () => ({ default: { updateNewsletter: vi.fn(), updateCurrentUser: vi.fn() } }));
vi.mock("@/store/hooks", () => ({
  useAppDispatch: () => vi.fn(),
  useAppSelector: (selector: (s: typeof state) => unknown) => selector(state),
}));

// @see FR-profile-gdpr: Newsletter consent (switch in the Preferences card)
describe("ProfileNewsletterSwitch", () => {
  beforeEach(() => {
    state.user.user = null;
  });

  it("nominal: a subscribed user sees a labelled switch turned on", () => {
    state.user.user = { newsletterOptIn: true };
    const html = renderToStaticMarkup(<ProfileNewsletterSwitch />);

    expect(html).toContain('role="switch"');
    expect(html).toContain('aria-checked="true"');
    expect(html).toContain('for="profile-newsletter-switch"');
    expect(html).toContain("switchLabel");
  });

  it("edge: an existing user without the field, or no loaded user, sees the switch off", () => {
    state.user.user = { username: "player" };
    expect(renderToStaticMarkup(<ProfileNewsletterSwitch />)).toContain('aria-checked="false"');

    state.user.user = null;
    expect(renderToStaticMarkup(<ProfileNewsletterSwitch />)).toContain('aria-checked="false"');
  });

  it("lives in the Preferences card, in a labelled « E-mails » group", () => {
    const html = renderToStaticMarkup(<ProfilePreferencesSection />);

    expect(html).toMatch(/role="group" aria-labelledby="profile-preferences-emails"/);
    expect(html).toContain("newsletter.sectionLabel");
    expect(html).toContain('id="profile-newsletter-switch"');
  });
});
