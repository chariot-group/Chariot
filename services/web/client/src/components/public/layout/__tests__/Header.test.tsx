import { NextIntlClientProvider } from "next-intl";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import Header from "@/components/public/layout/Header";
import { LANGUAGE_ENDONYMS } from "@/hooks/public/useLanguageSwitcher";
import fr from "@/../messages/fr.json";

vi.mock("next/navigation", () => ({ usePathname: () => "/fr", useRouter: () => ({ push: vi.fn() }) }));

const render = () =>
  renderToStaticMarkup(
    <NextIntlClientProvider
      locale="fr"
      messages={fr}>
      <Header />
    </NextIntlClientProvider>,
  );

/** Header language selector (FR-public-site — Language selector, docs/design.md §2.5). */
describe("public header language selector", () => {
  it("nominal: the app Select trigger shows a translation icon and the current language code", () => {
    const trigger = render().match(/<button[^>]*data-testid="language-select"[\s\S]*?<\/button>/)?.[0] ?? "";
    expect(trigger).toContain('data-slot="select-trigger"');
    expect(trigger).toContain(`aria-label="${fr.public.header.languageSwitcher}"`);
    expect(trigger).toContain("lucide-languages");
    expect(trigger).toMatch(/>fr</);
  });

  it("edge: each language is named in its own language", () => {
    expect(LANGUAGE_ENDONYMS).toEqual({ fr: "Français", en: "English", es: "Español" });
  });

  it("guard: no globe icon nor flag emoji", () => {
    const html = render();
    expect(html).not.toContain("lucide-globe");
    expect(html).not.toMatch(/\p{Regional_Indicator}/u);
    for (const label of Object.values(LANGUAGE_ENDONYMS)) expect(label).not.toMatch(/\p{Regional_Indicator}/u);
  });
});
