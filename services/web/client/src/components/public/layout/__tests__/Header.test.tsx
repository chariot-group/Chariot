import Link from "next/link";
import { NextIntlClientProvider } from "next-intl";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { Coins, LayoutGrid, Tag } from "lucide-react";
import Header, { MobileMenuNav } from "@/components/public/layout/Header";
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

const MENU_ITEMS = [
  { libelle: fr.public.header.features, id: "features", icon: LayoutGrid },
  { libelle: fr.public.header.howWorks, id: "how-it-works", icon: Coins },
  { libelle: fr.public.header.packs, id: "packs", icon: Tag },
];

const renderMenu = () =>
  renderToStaticMarkup(
    <MobileMenuNav
      label={fr.public.header.menu}
      items={MENU_ITEMS}
      onSelect={() => {}}>
      <Link href="/fr/welcome">footer</Link>
    </MobileMenuNav>,
  );

/** Burger menu laid out like the app mobile sidebar (FR-public-site — Mobile menu). */
describe("public mobile menu", () => {
  it("nominal: section links are Chariot menu rows with a leading icon, in order", () => {
    const html = renderMenu();
    expect(html).toContain(`aria-label="${fr.public.header.menu}"`);
    const rows = [...html.matchAll(/<button[^>]*class="([^"]*)"[^>]*>([\s\S]*?)<\/button>/g)];
    expect(rows.map((row) => row[2].replace(/<[^>]+>/g, ""))).toEqual([
      fr.public.header.features,
      fr.public.header.howWorks,
      fr.public.header.packs,
    ]);
    for (const [, className, content] of rows) {
      expect(className).toContain("rounded-[10px]");
      expect(className).toContain("hover:bg-white/10");
      expect(content).toContain("<svg");
    }
  });

  it("edge: the first row, focused when the drawer opens, is highlighted for keyboard focus only", () => {
    const [first] = renderMenu().match(/<button[^>]*class="[^"]*"/g) ?? [];
    expect(first).toContain("focus:bg-transparent");
    expect(first).toContain("focus-visible:bg-white/10");
  });

  it("guard: no underline animation in the drawer, and the footer sits pinned at the bottom", () => {
    const html = renderMenu();
    expect(html).not.toContain("after:scale-x-0");
    expect(html).toMatch(/<div class="mt-auto[^"]*bg-card[^"]*"><a href="\/fr\/welcome">footer<\/a><\/div>/);
  });
});
