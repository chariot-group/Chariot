import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import EditCharacterLabel from "@/components/character/EditCharacterLabel";

vi.mock("next-intl", () => ({
  useTranslations: () => (key: string) => key,
}));

const source = (path: string) => readFileSync(`${process.cwd()}/src/components/character/${path}`, "utf8");
const messages = (lang: string) =>
  JSON.parse(readFileSync(`${process.cwd()}/messages/${lang}.json`, "utf8")) as {
    characterDetail: Record<string, string>;
  };

/** @see FR-frontend-button-system (Character sheet footer) */
describe("FR-frontend-button-system — sheet footer buttons", () => {
  it("nominal: the edit label is short below sm and full above", () => {
    const html = renderToStaticMarkup(<EditCharacterLabel />);

    expect(html).toContain('<span class="truncate sm:hidden">editCharacterShort</span>');
    expect(html).toContain('<span class="hidden truncate sm:inline">editCharacter</span>');
    for (const lang of ["fr", "en", "es"]) expect(messages(lang).characterDetail.editCharacterShort).toBeTruthy();
    expect(messages("fr").characterDetail.editCharacterShort).toBe("Modifier");
  });

  it("edge: plain and split edit buttons use the label and keep the full accessible name", () => {
    for (const file of ["CharacterDetailView.tsx", "levelUp/LevelUpEditButton.tsx"]) {
      const code = source(file);
      expect(code).toContain("<EditCharacterLabel />");
      expect(code.slice(0, code.indexOf("<EditCharacterLabel />")).slice(-400)).toContain('align="start"');
      expect(code).toContain('aria-label={t("editCharacter")}');
      expect(code).not.toContain('<span className="truncate">{t("editCharacter")}</span>');
    }
  });

  it("guard: « Exporter en PDF » keeps the button typography (no local size or weight)", () => {
    const code = source("CharacterDetailView.tsx");
    const exportButton = code.slice(code.indexOf("const exportPdfButton"), code.indexOf("const exportPdfAction"));

    expect(exportButton).not.toMatch(/text-xs|text-sm|font-semibold/);
    expect(exportButton).toContain('align="start"');
    expect(exportButton).toContain('{t("exportPdfShort")}');
    for (const lang of ["fr", "en", "es"]) expect(messages(lang).characterDetail.exportPdfShort).toBeTruthy();
  });
});
