import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";
import messages from "@/../messages/fr.json";
import { BuilderOptionList } from "@/components/characterBuilder/fields/BuilderOptionList";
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
    expect(card(html, "athletics")).toContain("border-primary-light bg-primary/15");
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
    expect(card(html, "athletics")).toMatch(/<button[^>]*class="relative z-10/);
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
