import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";
import messages from "@/../messages/fr.json";
import { GuestSheetActions } from "@/components/guest/GuestSheetActions";

const render = (authenticated: boolean, canEdit = true) =>
  renderToStaticMarkup(
    <NextIntlClientProvider
      locale="fr"
      messages={messages}>
      <GuestSheetActions
        authenticated={authenticated}
        canEdit={canEdit}
        editDescriptionId="needs-account"
        onEdit={() => undefined}
        onDownload={() => undefined}
        onSave={() => undefined}
      />
    </NextIntlClientProvider>,
  );

const iconOnly = (html: string, label: string) =>
  new RegExp(`<span class="[^"]*max-sm:sr-only[^"]*">${label}</span>`).test(html);

describe("GuestSheetActions — FR-character-builder-guest (Guest sheet page, phone footer)", () => {
  it("nominal: on one line, edit and download are icons with accessible names, the save action keeps its label", () => {
    const html = render(false);

    expect(html).not.toMatch(/class="[^"]*(?<!sm:)flex-wrap/);
    expect(iconOnly(html, "Modifier avec l&#x27;assistant")).toBe(true);
    expect(iconOnly(html, "Télécharger en PDF")).toBe(true);
    expect(html).toContain('<span class="truncate">Enregistrer mon personnage</span>');
    expect(html.match(/max-sm:w-9/g)).toHaveLength(2);
  });

  it("nominal: one icon per action without an account — builder to edit, save to save, never the login icon", () => {
    const html = render(false);

    expect(html).toContain("lucide-scroll-text");
    expect(html).toContain("lucide-save");
    expect(html).not.toContain("lucide-log-in");
  });

  it("edge: signed in, the save action reads « Enregistrer dans mes personnages » and edit has no account hint", () => {
    const html = render(true);

    expect(html).toContain('<span class="truncate">Enregistrer dans mes personnages</span>');
    expect(html).not.toContain("needs-account");
    // Same icons as without an account.
    expect(html).toContain("lucide-scroll-text");
    expect(html).toContain("lucide-save");
  });

  it("guard: without a ruleset the edit button is disabled, still named, and points to the account hint", () => {
    const html = render(false, false);

    expect(html).toMatch(/<button[^>]*disabled=""[^>]*aria-describedby="needs-account"/);
    expect(iconOnly(html, "Modifier avec l&#x27;assistant")).toBe(true);
  });
});
