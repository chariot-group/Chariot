import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";
import messages from "@/../messages/fr.json";
import { BuilderOptionList, optionSections } from "@/components/characterBuilder/fields/BuilderOptionList";
import { skillGrantMastery } from "@/lib/characterBuilder/skillGrant";
import type { ResolvedEntry } from "@/lib/rulesetEngine/types";

/**
 * Skill choices of the builder look like the sheet skills: icon, label, mastery pastille.
 * @see FR-ruleset-character-builder — Web builder UI (Skill choices)
 */

const skill = (key: string, label: string, sheetKey?: string): ResolvedEntry => ({
  type: "skill",
  key,
  label,
  tags: [],
  data: sheetKey ? { sheetKey, ability: "strength" } : {},
});

const options = [
  {
    ...skill("athletics", "Athlétisme", "athletics"),
    description: "Escalader, sauter, nager et lutter.",
  },
  skill("perception", "Perception", "perception"),
  skill("homebrew", "Compétence maison"),
];

const render = (props: {
  mastery?: number;
  selected?: string[];
  multiple?: boolean;
  acquired?: Record<string, string[]>;
}) =>
  renderToStaticMarkup(
    <NextIntlClientProvider
      locale="fr"
      messages={messages}>
      <BuilderOptionList
        name="skills"
        options={options}
        selected={props.selected ?? []}
        multiple={props.multiple ?? true}
        mastery={props.mastery}
        acquired={props.acquired}
        onChange={() => undefined}
      />
    </NextIntlClientProvider>,
  );

/** Markup of the option card of `key`. */
const card = (html: string, key: string) => {
  const start = html.lastIndexOf("<li", html.indexOf(`id="skills-${key}"`));
  return html.slice(start, html.indexOf("</li>", start));
};

describe("BuilderOptionList skill pastilles — FR-ruleset-character-builder (Skill choices)", () => {
  it("nominal: an offered skill shows an empty circle (not mastered yet), a chosen one the blue mastery pastille", () => {
    const html = render({ mastery: 2, selected: ["athletics"] });

    expect(card(html, "athletics")).toContain("lucide-footprints");
    expect(card(html, "athletics")).toContain('data-mastery="2"');
    // Like a mastered sheet skill: italic name, neutral card (no tinted selected state), light hover.
    expect(card(html, "athletics")).toMatch(/<label[^>]*class="[^"]*italic/);
    expect(card(html, "athletics")).not.toContain("bg-blue/15");
    expect(card(html, "athletics")).not.toContain("border-primary-light");
    expect(card(html, "athletics")).toContain("hover:bg-gray/50");
    expect(card(html, "perception")).toContain("lucide-eye");
    // Not chosen yet: empty circle, like a skill not mastered on the sheet.
    expect(card(html, "perception")).toContain('data-mastery="0"');
    expect(card(html, "perception")).not.toMatch(/<label[^>]*class="[^"]*italic/);
    // No checkbox drawn: the native input is visually hidden, the pastille is decorative.
    expect(html).not.toContain('role="checkbox"');
    expect(card(html, "athletics")).toMatch(/<input[^>]*type="checkbox"[^>]*class="peer sr-only"/);
    expect(card(html, "athletics")).toMatch(/<img[^>]*aria-hidden="true"/);
  });

  it("nominal: an expertise grant shows the expertise pastille once chosen", () => {
    const html = render({ mastery: 3, selected: ["perception"] });
    expect(card(html, "perception")).toContain('data-mastery="3"');
    expect(card(html, "athletics")).toContain('data-mastery="0"');
    expect(skillGrantMastery({ fromType: "skill", effects: [{ op: "set", target: "skills.{key}", value: 3 }] })).toBe(
      3,
    );
    expect(skillGrantMastery({ fromType: "skill", effects: [{ op: "set", target: "skills.{key}", value: 2 }] })).toBe(
      2,
    );
  });

  it("edge: a skill without a known icon keeps its pastille, a single skill choice stays a radio", () => {
    const html = render({ mastery: 2, multiple: false });

    expect(card(html, "homebrew")).not.toContain("lucide-");
    expect(card(html, "homebrew")).toContain('data-mastery="0"');
    expect(card(html, "homebrew")).toMatch(/<input[^>]*type="radio"[^>]*name="skills"/);
    // The stretched label keeps the name and the whole-card click.
    expect(card(html, "homebrew")).toContain('<label for="skills-homebrew"');
  });

  it("edge: other choices (languages…) keep their checkbox, without pastille", () => {
    expect(skillGrantMastery({ fromType: "language", effects: [] })).toBeUndefined();
    const html = render({ selected: ["athletics"] });

    expect(html).toContain('role="checkbox"');
    expect(html).not.toContain("data-mastery");
    expect(html).not.toContain("lucide-footprints");
    // Other choices keep the violet selected state.
    expect(card(html, "athletics")).toContain("border-primary-light bg-primary/15 hover:bg-primary/20");
    // Hover of an option not chosen: background only, the border stays.
    expect(card(html, "perception")).toContain("hover:bg-gray");
    expect(html).not.toContain("hover:border-ring");
    // Checkbox and label stay vertically centered when the grid row stretches the card.
    expect(card(html, "athletics")).toMatch(/<li class="[^"]*flex-col justify-center/);
    expect(card(html, "athletics")).toMatch(/<div class="flex min-w-0 items-center gap-3">/);
  });

  it("edge: an option already acquired elsewhere is shown chosen, locked, with its source", () => {
    const html = render({ selected: [], acquired: { athletics: ["Soldat"] } });

    expect(card(html, "athletics")).toMatch(/<button[^>]*role="checkbox"[^>]*aria-checked="true"[^>]*disabled=""/);
    expect(card(html, "athletics")).toContain("Déjà acquis : Soldat");
    expect(card(html, "perception")).not.toContain('disabled=""');
    // Skill pastilles: an acquired skill shows its pastille and its hidden input is disabled.
    const skills = render({ mastery: 2, selected: [], acquired: { perception: ["Elfe"] } });
    expect(card(skills, "perception")).toContain('data-mastery="2"');
    expect(card(skills, "perception")).toMatch(/<input[^>]*disabled=""/);
  });

  it("edge: once the imposed count is reached, the other options are disabled, the chosen ones stay uncheckable", () => {
    const html = renderToStaticMarkup(
      <NextIntlClientProvider
        locale="fr"
        messages={messages}>
        <BuilderOptionList
          name="skills"
          options={options}
          selected={["athletics"]}
          multiple
          maxSelected={1}
          onChange={() => undefined}
        />
      </NextIntlClientProvider>,
    );

    expect(card(html, "athletics")).not.toContain('disabled=""');
    expect(card(html, "perception")).toContain('disabled=""');
    expect(card(html, "perception")).toContain("opacity-60");
  });

  it("edge: in a single choice, a locked acquired option and the real choice are both checked (separate groups)", () => {
    const html = render({ multiple: false, selected: ["perception"], acquired: { athletics: ["Elfe"] } });

    expect(card(html, "perception")).toMatch(/<input[^>]*type="radio"[^>]*name="skills"[^>]*checked=""/);
    expect(card(html, "athletics")).toMatch(
      /<input[^>]*type="radio"[^>]*name="skills-acquired-athletics"[^>]*checked=""/,
    );
  });

  it("edge: an option disabled by the rules shows its reason, a hint shows under any option", () => {
    const html = renderToStaticMarkup(
      <NextIntlClientProvider
        locale="fr"
        messages={messages}>
        <BuilderOptionList
          name="skills"
          options={[
            { ...skill("athletics", "Athlétisme"), hint: "Nécessite 13 en Force" },
            { ...skill("perception", "Perception"), disabled: true, disabledReason: "Nécessite 13 en Sagesse" },
          ]}
          selected={[]}
          multiple={false}
          onChange={() => undefined}
        />
      </NextIntlClientProvider>,
    );

    expect(card(html, "athletics")).toContain("Nécessite 13 en Force");
    expect(card(html, "athletics")).not.toContain('disabled=""');
    expect(card(html, "perception")).toContain("Nécessite 13 en Sagesse");
    expect(card(html, "perception")).toMatch(/<input[^>]*disabled=""/);
  });

  it("edge: an option not advised stays selectable and shows its reason as a warning", () => {
    const html = renderToStaticMarkup(
      <NextIntlClientProvider
        locale="fr"
        messages={messages}>
        <BuilderOptionList
          name="skills"
          options={[{ ...skill("druid", "Druide"), warning: "Nécessite 13 en Sagesse" }]}
          selected={[]}
          multiple={false}
          onChange={() => undefined}
        />
      </NextIntlClientProvider>,
    );

    expect(card(html, "druid")).toContain("Avertissement : </span>Nécessite 13 en Sagesse");
    expect(card(html, "druid")).toContain("text-yellow");
    expect(card(html, "druid")).not.toContain('disabled=""');
  });

  it("failure: a skill grant without a numeric `set` effect falls back to proficiency", () => {
    expect(skillGrantMastery({ fromType: "skill", effects: [] })).toBe(2);
    expect(
      skillGrantMastery({ fromType: "skill", effects: [{ op: "grant", target: "proficiencies", value: ["{key}"] }] }),
    ).toBe(2);
  });
});

describe("BuilderOptionList details — FR-ruleset-character-builder (Layout: details popover)", () => {
  it("nominal: an option with a description has a ⓘ button opening a popover, nothing expanded in the card", () => {
    const html = render({});
    const athletics = card(html, "athletics");

    expect(athletics).toMatch(/<button[^>]*aria-label="Détails : Athlétisme"[^>]*>/);
    expect(athletics).toMatch(/<button[^>]*aria-haspopup="dialog"[^>]*aria-expanded="false"/);
    expect(athletics).toContain("lucide-info");
    // Closed popover: the description is not in the card, so no card of the row grows.
    expect(html).not.toContain("<details");
    expect(html).not.toContain("Escalader, sauter, nager et lutter.");
  });

  it("edge: an option without description has no ⓘ, and the ⓘ sits above the stretched label (never toggles)", () => {
    const html = render({});

    expect(card(html, "perception")).not.toContain("lucide-info");
    expect(card(html, "athletics")).toMatch(/<button[^>]*class="[^"]*relative z-10/);
  });

  it("edge: an option with facts but no description still has its ⓘ", () => {
    const html = renderToStaticMarkup(
      <NextIntlClientProvider
        locale="fr"
        messages={messages}>
        <BuilderOptionList
          name="skills"
          options={[
            {
              ...skill("perception", "Perception", "perception"),
              facts: [{ id: "ability", label: "Caractéristique", format: "keys", items: [{ label: "Sagesse" }] }],
            },
          ]}
          selected={[]}
          multiple
          onChange={() => undefined}
        />
      </NextIntlClientProvider>,
    );

    expect(html).toMatch(/<button[^>]*aria-label="Détails : Perception"/);
    // Closed popover: the facts are not rendered in the card.
    expect(html).not.toContain("Sagesse");
  });
});

describe("BuilderOptionList sections — FR-ruleset-character-builder (Option sections)", () => {
  const tool = (key: string, label: string, section?: string): ResolvedEntry => ({
    type: "tool",
    key,
    label,
    tags: [],
    data: {},
    ...(section ? { section } : {}),
  });
  const renderTools = (toolOptions: ResolvedEntry[], selected: string[] = []) =>
    renderToStaticMarkup(
      <NextIntlClientProvider
        locale="fr"
        messages={messages}>
        <BuilderOptionList
          name="tools"
          options={toolOptions}
          selected={selected}
          multiple
          maxSelected={1}
          onChange={() => undefined}
        />
      </NextIntlClientProvider>,
    );

  it("nominal: tools of two categories are grouped under named sub-headings, in order", () => {
    const html = renderTools([
      tool("brewers-supplies", "Matériel de brasseur", "Outils d'artisan"),
      tool("lute", "Luth", "Instruments de musique"),
      tool("smiths-tools", "Outils de forgeron", "Outils d'artisan"),
    ]);

    expect(html).toContain('role="group" aria-labelledby="tools-section-0"');
    expect(html).toContain('id="tools-section-0"');
    expect(html.indexOf("Outils d&#x27;artisan")).toBeLessThan(html.indexOf("Instruments de musique"));
    // Both artisan tools sit in the first section, before the musical instruments heading.
    expect(html.indexOf("Outils de forgeron")).toBeLessThan(html.indexOf("Instruments de musique"));
  });

  it("edge: a single section shows no sub-heading; options without section come last", () => {
    expect(renderTools([tool("a", "A", "Elfe"), tool("b", "B", "Elfe")])).not.toContain("tools-section-");

    const html = renderTools([tool("x", "Sans catégorie"), tool("lute", "Luth", "Instruments de musique")]);
    expect(html.indexOf("Luth")).toBeLessThan(html.indexOf("Sans catégorie"));
  });

  it("failure guard: the imposed count disables options across sections", () => {
    const html = renderTools(
      [
        tool("brewers-supplies", "Matériel de brasseur", "Outils d'artisan"),
        tool("lute", "Luth", "Instruments de musique"),
      ],
      ["brewers-supplies"],
    );
    const lute = html.slice(html.lastIndexOf("<li", html.indexOf('id="tools-lute"')));
    expect(lute.slice(0, lute.indexOf("</li>"))).toContain("disabled");
  });
});

describe("optionSections", () => {
  it("nominal: groups by section in order of first option, untitled last", () => {
    const entry = (key: string, section?: string): ResolvedEntry => ({
      type: "t",
      key,
      label: key,
      tags: [],
      data: {},
      ...(section ? { section } : {}),
    });
    expect(
      optionSections([entry("a", "S1"), entry("x"), entry("b", "S2"), entry("c", "S1")]).map((section) => [
        section.label,
        section.options.map((option) => option.key),
      ]),
    ).toEqual([
      ["S1", ["a", "c"]],
      ["S2", ["b"]],
      [undefined, ["x"]],
    ]);
  });
});

describe("BuilderOptionList fixed columns — FR-ruleset-character-builder (Option order and fixed columns)", () => {
  const renderColumns = (columns?: number) =>
    renderToStaticMarkup(
      <NextIntlClientProvider
        locale="fr"
        messages={messages}>
        <BuilderOptionList
          name="alignment"
          options={options}
          selected={[]}
          multiple={false}
          columns={columns}
          onChange={() => undefined}
        />
      </NextIntlClientProvider>,
    );

  it("nominal: config.columns 3 gives a list on a phone and exactly three columns from md", () => {
    const html = renderColumns(3);
    expect(html).toContain('<ul class="grid grid-cols-1 gap-2 md:grid-cols-3">');
    expect(html).not.toContain("xl:grid-cols-3");
    // Options keep their given order (row by row).
    expect(html.indexOf("Athlétisme")).toBeLessThan(html.indexOf("Perception"));
  });

  it("edge: without columns the options wrap on up to three columns", () => {
    expect(renderColumns()).toContain('<ul class="grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-3">');
  });

  it("failure guard: an unsupported column count falls back to the default wrap", () => {
    expect(renderColumns(5)).toContain('<ul class="grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-3">');
  });
});
