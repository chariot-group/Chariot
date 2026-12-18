/** @see FR-combat-initiative-tracker (Battle Configuration — group multi-select) */

import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import fr from "@/../messages/fr.json";
import { MultiSelect, multiSelectSummary, toggleAllMultiSelectValues } from "@/components/ui/multi-select";

const options = [
  { value: "g1", label: "Gobelins" },
  { value: "g2", label: "Loups" },
  { value: "party", label: "Participants" },
];

function render(value: string[]) {
  return renderToStaticMarkup(
    <NextIntlClientProvider
      locale="fr"
      messages={fr}>
      <MultiSelect
        value={value}
        onChange={vi.fn()}
        options={options}
        placeholder="Choisir les groupes"
      />
    </NextIntlClientProvider>,
  );
}

describe("FR-combat-initiative-tracker — group multi-select", () => {
  it("nominal: closed, a select-like trigger with a chevron and no text field", () => {
    const html = render([]);

    expect(html).toContain("Choisir les groupes");
    expect(html).toContain("lucide-chevron-down");
    expect(html).not.toContain("<input");
  });

  it("nominal: the trigger summarises the selected groups in option order", () => {
    expect(multiSelectSummary(options, ["g2", "g1"])).toBe("Gobelins, Loups");
    expect(render(["g2"])).toContain("Loups");
  });

  it("edge: select all keeps disabled values and selects every enabled one", () => {
    expect(toggleAllMultiSelectValues(options, ["party"], ["party"])).toEqual(["party", "g1", "g2"]);
  });

  it("edge: select all clears enabled values when all are selected, not the disabled ones", () => {
    expect(toggleAllMultiSelectValues(options, ["party", "g1", "g2"], ["party"])).toEqual(["party"]);
  });

  it("guard: nothing selected gives no summary (placeholder shown)", () => {
    expect(multiSelectSummary(options, [])).toBeNull();
    expect(multiSelectSummary(options, ["unknown"])).toBeNull();
  });
});
