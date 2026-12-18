import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";
import messages from "@/../messages/fr.json";
import { LevelUpUncertainNote } from "@/components/character/levelUp/LevelUpUncertainNote";
import type { SheetImportIgnored } from "@/lib/characterBuilder/sheetImport";

const render = (ignored: SheetImportIgnored[]) =>
  renderToStaticMarkup(
    <NextIntlClientProvider
      locale="fr"
      messages={messages}>
      <LevelUpUncertainNote ignored={ignored} />
    </NextIntlClientProvider>,
  ).replace(/&#x27;/g, "'");

describe("LevelUpUncertainNote — FR-character-level-up-draft (Character without stored answers)", () => {
  it("nominal: says the level-up may be uncertain and lists each ignored value with what it is", () => {
    const html = render([
      { value: "Forgelier", type: "race" },
      { value: "Rouge", type: "subrace" },
      { value: "Idiot du village", type: "background" },
      { value: "Voie de la bête", type: "subclass" },
    ]);
    expect(html).toContain('role="note"');
    expect(html).toContain("créé sans l'assistant");
    expect(html).toContain("Non reconnus par les règles, ignorés :");
    for (const line of ["Race : Forgelier", "Sous-race : Rouge", "Historique : Idiot du village", "Sous-classe : Voie de la bête"])
      expect(html).toContain(`<li class="break-words">${line}</li>`);
  });

  it("edge: a catalog type without a name of its own is shown as « Autre »", () => {
    expect(render([{ value: "Lune noire", type: "pact" }])).toContain("Autre : Lune noire");
  });

  it("edge: without ignored values only the uncertainty text is shown", () => {
    const html = render([]);
    expect(html).toContain("créé sans l'assistant");
    expect(html).not.toContain("Non reconnus");
  });
});
