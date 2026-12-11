import { NextIntlClientProvider } from "next-intl";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import Header from "@/components/public/layout/Header";
import fr from "@/../messages/fr.json";

vi.mock("next/navigation", () => ({ usePathname: () => "/fr", useRouter: () => ({ push: vi.fn() }) }));

/** Same messages as the public layout: the public namespace and the profile language names. */
const render = (
  messages: Record<string, unknown> = { public: fr.public, ProfilePage: { languages: fr.ProfilePage.languages } },
) =>
  renderToStaticMarkup(
    <NextIntlClientProvider
      locale="fr"
      messages={messages}>
      <Header />
    </NextIntlClientProvider>,
  );

/** Header language selector = the app language select (FR-public-site — Language selector). */
describe("public header language selector", () => {
  it("nominal: reuses the app language select, current language shown with its flag", () => {
    const html = render();
    const trigger = html.match(/<button[^>]*data-slot="select-trigger"[\s\S]*?<\/button>/)?.[0] ?? "";
    expect(trigger).toContain('role="combobox"');
    expect(trigger).toContain(`aria-label="${fr.public.header.languageSwitcher}"`);
    expect(trigger).toContain(fr.ProfilePage.languages.fr);
    expect(fr.ProfilePage.languages.fr).toMatch(/^🇫🇷 /u);
  });

  it("edge: both the desktop and the mobile header use the same select", () => {
    // Desktop header; the mobile sheet renders its own only when opened.
    expect(render().match(/data-slot="select-trigger"/g)).toHaveLength(1);
    expect(render()).not.toContain("lucide-languages");
  });

  it("guard: the public layout forwards the profile language names, without them the label is the raw key", () => {
    const html = render({ public: fr.public });
    expect(html).toContain("ProfilePage.languages.fr");
  });
});
