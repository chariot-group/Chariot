import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import ReadProfile from "@/components/profile/ReadProfile";
import type { User } from "@/types/user";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string, values?: Record<string, unknown>) =>
    values ? `${key}(${Object.values(values).join(",")})` : key,
}));
vi.mock("@/components/media/MediaAvatar", () => ({ MediaAvatar: () => <span data-testid="avatar" /> }));

// @see FR-profile-gdpr: Newsletter consent
const base = { keycloakId: "kc-1", username: "player", firstName: "Jean", lastName: "Dupont", email: "j@example.test" };
const render = (user: User | null) =>
  renderToStaticMarkup(
    <ReadProfile
      user={user}
      onEdit={() => {}}
    />,
  );

describe("ReadProfile — newsletter status", () => {
  it("nominal: a subscribed user reads « subscribed »", () => {
    expect(render({ ...base, newsletterOptIn: true } as User)).toContain("newsletterStatus(newsletterSubscribed)");
  });

  it("edge: an existing user without the field reads « not subscribed »", () => {
    expect(render(base as User)).toContain("newsletterStatus(newsletterNotSubscribed)");
  });

  it("failure: no loaded user never reads as subscribed", () => {
    expect(render(null)).not.toContain("newsletterStatus(newsletterSubscribed)");
  });
});
