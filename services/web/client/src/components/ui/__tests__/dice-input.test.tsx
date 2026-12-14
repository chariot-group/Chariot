import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { DiceInput } from "@/components/ui/dice-input";

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));

const noop = () => {};

/** @see FR-character-list-card (dice suggestions); the dice help is the field help (FR-character-field-help). */
describe("DiceInput", () => {
  it("nominal: the dice field is a combobox that keeps the typed value", () => {
    const html = renderToStaticMarkup(
      <DiceInput
        id="dice"
        value="2d"
        onChange={noop}
        suggestionsLabel="Dice suggestions"
      />,
    );

    expect(html).toContain('id="dice"');
    expect(html).toContain('role="combobox"');
    expect(html).toContain('aria-autocomplete="list"');
    expect(html).toContain('value="2d"');
  });

  it("edge: the suggestions stay closed until the player types in the field", () => {
    const html = renderToStaticMarkup(
      <DiceInput
        id="dice"
        value="2d"
        onChange={noop}
        suggestionsLabel="Dice suggestions"
      />,
    );

    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain('role="listbox"');
  });
});
