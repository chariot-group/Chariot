/** @see FR-group-npc-encounter-builder */

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SearchableSelect } from "@/components/ui/searchable-select";

const options = [{ value: "goblin", label: "Gobelin", description: "Facteur de puissance 1/4" }];

function render(props: Partial<React.ComponentProps<typeof SearchableSelect>>) {
  return renderToStaticMarkup(
    <SearchableSelect
      value={null}
      onChange={vi.fn()}
      options={options}
      placeholder="Choisir un monstre"
      searchPlaceholder="Rechercher un monstre"
      {...props}
    />,
  );
}

describe("FR-group-npc-encounter-builder — SearchableSelect select trigger", () => {
  it("nominal: empty, shows a select-like trigger with the placeholder and a chevron", () => {
    const html = render({ selectTrigger: true });

    expect(html).toContain('aria-haspopup="listbox"');
    expect(html).toContain("Choisir un monstre");
    expect(html).toContain("lucide-chevron-down");
    expect(html).not.toContain("<input");
  });

  it("edge: with a value, shows the monster and its challenge rating", () => {
    const html = render({ selectTrigger: true, value: "goblin" });

    expect(html).toContain("Gobelin");
    expect(html).toContain("Facteur de puissance 1/4");
  });

  it("guard: without the option, an empty select keeps the search field", () => {
    const html = render({});

    expect(html).toContain("<input");
    expect(html).not.toContain("aria-haspopup");
  });
});
