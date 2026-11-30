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

const render = (props: { mastery?: number; selected?: string[]; multiple?: boolean }) =>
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
  it("nominal: every offered skill shows its sheet icon and the blue mastery pastille, a chosen one is ringed in blue", () => {
    const html = render({ mastery: 2, selected: ["athletics"] });

    expect(card(html, "athletics")).toContain("lucide-footprints");
    expect(card(html, "athletics")).toContain('data-mastery="2"');
    // The ring stays within the 20 px of the sheet pastille.
    expect(card(html, "athletics")).toContain("size-5");
    expect(card(html, "athletics")).toContain("border border-blue");
    expect(card(html, "athletics")).toMatch(/<img[^>]*width="13"/);
    // Like a mastered sheet skill: italic name, neutral card (no tinted selected state), light hover.
    expect(card(html, "athletics")).toMatch(/<label[^>]*class="[^"]*italic/);
    expect(card(html, "athletics")).not.toContain("bg-blue/15");
    expect(card(html, "athletics")).not.toContain("border-primary-light");
    expect(card(html, "athletics")).toContain("hover:bg-gray/50");
    expect(card(html, "perception")).toContain("lucide-eye");
    // Not chosen yet: same blue pastille (it would be mastered), no ring, neutral card.
    expect(card(html, "perception")).toContain('data-mastery="2"');
    expect(card(html, "perception")).not.toContain("border-blue");
    expect(card(html, "perception")).toMatch(/<img[^>]*width="20"/);
    expect(card(html, "perception")).not.toMatch(/<label[^>]*class="[^"]*italic/);
    // No checkbox drawn: the native input is visually hidden, the pastille is decorative.
    expect(html).not.toContain('role="checkbox"');
    expect(card(html, "athletics")).toMatch(/<input[^>]*type="checkbox"[^>]*class="peer sr-only"/);
    expect(card(html, "athletics")).toMatch(/<img[^>]*aria-hidden="true"/);
  });

  it("nominal: an expertise grant shows the expertise pastille on every offered skill", () => {
    const html = render({ mastery: 3, selected: ["perception"] });
    expect(card(html, "perception")).toContain('data-mastery="3"');
    expect(card(html, "athletics")).toContain('data-mastery="3"');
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
    expect(card(html, "homebrew")).toContain('data-mastery="2"');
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
});
