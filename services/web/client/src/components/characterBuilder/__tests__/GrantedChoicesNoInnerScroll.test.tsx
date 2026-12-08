import fs from "node:fs";
import path from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";
import messages from "@/../messages/fr.json";
import { GrantedChoicesField } from "@/components/characterBuilder/fields/GrantedChoicesField";
import type { BuilderFieldProps } from "@/components/characterBuilder/builderFieldTypes";
import type { EvaluatedField, EvaluatedGrant, ResolvedEntry } from "@/lib/rulesetEngine/types";

/**
 * No option list scrolls inside the builder form: the whole list is shown, only the page scrolls (a nested scroll area
 * traps the finger on mobile and hides the remaining options).
 * @see FR-ruleset-character-builder — Web builder UI (Layout), docs/design.md §5.3.10
 */

const feat = (index: number): ResolvedEntry => ({
  type: "feat",
  key: `feat-${index}`,
  label: `Don ${index}`,
  tags: [],
  data: {},
});

const grant = (count: number): EvaluatedGrant => ({
  key: "human:feat",
  id: "variant-human-feat",
  label: "Don",
  suggested: false,
  ownerKey: "variant-human",
  ownerLabel: "Humain (variante)",
  fromType: "feat",
  effects: [],
  options: Array.from({ length: count }, (_, index) => feat(index + 1)),
  expectedCount: 1,
  chosen: [],
});

const field: (count: number) => EvaluatedField = (count) => ({
  id: "otherChoices",
  type: "grantedChoices",
  label: "Choix",
  required: true,
  locked: false,
  suggestion: null,
  value: null,
  answered: false,
  grants: [grant(count)],
});

const render = (count: number) =>
  renderToStaticMarkup(
    <NextIntlClientProvider
      locale="fr"
      messages={messages}>
      <GrantedChoicesField
        {...({
          field: field(count),
          issues: [],
          domId: "builder-feats",
          embedded: false,
          onAnswer: () => undefined,
          onGrantAnswer: () => undefined,
        } as unknown as BuilderFieldProps)}
      />
    </NextIntlClientProvider>,
  );

describe("builder option lists without inner scroll — FR-ruleset-character-builder (Layout)", () => {
  it("nominal: a long feat list (40 options) is shown in full, with no scroll area nor max height", () => {
    const html = render(40);

    expect(html).not.toContain("overflow-y-auto");
    expect(html).not.toMatch(/max-h-/);
    expect(html.match(/type="radio"/g)).toHaveLength(40);
    expect(html).toContain("Don 40");
  });

  it("edge: a short list is unchanged, its options in order", () => {
    const html = render(2);

    expect(html.match(/type="radio"/g)).toHaveLength(2);
    expect(html.indexOf("Don 1")).toBeLessThan(html.indexOf("Don 2"));
    expect(html).not.toContain("overflow-y-auto");
  });

  it("failure guard: the details popover (ⓘ), a layer above the page, keeps its bounded scroll", () => {
    const source = fs.readFileSync(path.resolve(__dirname, "../fields/BuilderOptionList.tsx"), "utf8");

    expect(source).toMatch(/max-h-\[min\(28rem,70dvh\)\][^"]*overflow-y-auto/);
  });
});
