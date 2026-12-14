import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";
import messages from "@/../messages/fr.json";
import { EntitySelectField } from "@/components/characterBuilder/fields/EntitySelectField";
import { GrantedChoicesField } from "@/components/characterBuilder/fields/GrantedChoicesField";
import type { BuilderFieldProps } from "@/components/characterBuilder/builderFieldTypes";
import type { EvaluatedField, EvaluatedGrant, ResolvedEntry } from "@/lib/rulesetEngine/types";

/**
 * « Réinitialiser » of the builder choice cards.
 * @see FR-ruleset-character-builder — Web builder UI (Reset a choice)
 */

const option = (key: string, label: string): ResolvedEntry => ({ type: "language", key, label, tags: [], data: {} });

const field = (extra: Partial<EvaluatedField>): EvaluatedField => ({
  id: "choice",
  type: "entitySelect",
  label: "Race",
  required: true,
  locked: false,
  suggestion: null,
  value: null,
  answered: false,
  ...extra,
});

const grant = (extra: Partial<EvaluatedGrant>): EvaluatedGrant => ({
  key: "acolyte:languages",
  id: "languages",
  label: "Langues",
  suggested: false,
  ownerKey: "acolyte",
  ownerLabel: "Acolyte",
  fromType: "language",
  effects: [],
  options: [option("common", "Commun"), option("elvish", "Elfique"), option("dwarvish", "Nain")],
  expectedCount: 2,
  chosen: [],
  ...extra,
});

const BASE_PROPS = {
  issues: [],
  domId: "builder-f",
  embedded: false,
  onAnswer: () => {},
  onGrantAnswer: () => {},
} as unknown as BuilderFieldProps;

const render = (Component: (props: BuilderFieldProps) => React.ReactNode, props: Partial<BuilderFieldProps>) =>
  renderToStaticMarkup(
    <NextIntlClientProvider
      locale="fr"
      messages={messages}>
      <Component
        {...BASE_PROPS}
        {...props}
      />
    </NextIntlClientProvider>,
  );

/** Markup of the reset button named after `title`. */
const resetButton = (html: string, title: string) => {
  const at = html.indexOf(`aria-label="Réinitialiser : ${title}"`);
  if (at < 0) return undefined;
  const start = html.lastIndexOf("<button", at);
  return html.slice(start, html.indexOf(">", at));
};

describe("builder reset button — FR-ruleset-character-builder (Reset a choice)", () => {
  it("nominal: a grant with chosen languages has an active « Réinitialiser : Langues » button", () => {
    const html = render(GrantedChoicesField, {
      field: field({ type: "grantedChoices", grants: [grant({ chosen: ["elvish", "dwarvish"] })] }),
    });

    const button = resetButton(html, "Langues");
    expect(button).toBeDefined();
    expect(button).not.toContain('aria-disabled="true"');
  });

  it("edge: a grant whose only chosen options are « Déjà acquis » has nothing to reset (inert, still shown)", () => {
    const html = render(GrantedChoicesField, {
      field: field({
        type: "grantedChoices",
        grants: [grant({ chosen: ["common"], acquired: { common: ["Humain"] } })],
      }),
    });

    expect(resetButton(html, "Langues")).toContain('aria-disabled="true"');
  });

  it("edge: a chosen single choice can be reset; without answer the button is inert", () => {
    const options = [option("elf", "Elfe"), option("dwarf", "Nain")];
    const answered = render(EntitySelectField, {
      field: field({ options, value: "elf", answered: true }),
      answer: "elf",
    });
    const empty = render(EntitySelectField, { field: field({ options }), answer: undefined });

    expect(resetButton(answered, "Race")).not.toContain('aria-disabled="true"');
    expect(resetButton(empty, "Race")).toContain('aria-disabled="true"');
  });

  it("failure guard: an empty multiple choice keeps the button inert", () => {
    const html = render(EntitySelectField, {
      field: field({ type: "multiSelect", label: "Outils", options: [option("lute", "Luth")], value: [] }),
      answer: [],
    });

    expect(resetButton(html, "Outils")).toContain('aria-disabled="true"');
  });
});
