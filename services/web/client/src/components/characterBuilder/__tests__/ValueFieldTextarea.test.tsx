import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";
import messages from "@/../messages/fr.json";
import type { BuilderFieldProps } from "@/components/characterBuilder/builderFieldTypes";
import { ValueField } from "@/components/characterBuilder/fields/ValueField";
import type { BuilderEvaluation, EvaluatedField } from "@/lib/rulesetEngine/types";

/**
 * Long text fields of the builder (personality traits…) look like the sheet text cards: no resize handle.
 * @see FR-ruleset-character-builder — Web builder UI (Fields, Field widths), docs/design.md §5.3.10
 */

const evaluation = { pages: [], state: {}, formulas: {}, sheet: {}, issues: [], sources: {} } as BuilderEvaluation;

const textField = (multiline: boolean): EvaluatedField => ({
  id: "personalityTraits",
  type: "text",
  label: "Traits de personnalité",
  required: false,
  locked: false,
  suggestion: null,
  value: null,
  answered: false,
  config: multiline ? { multiline: true } : {},
});

const render = (multiline: boolean) =>
  renderToStaticMarkup(
    <NextIntlClientProvider
      locale="fr"
      messages={messages}>
      <ValueField
        {...({
          field: textField(multiline),
          evaluation,
          answer: undefined,
          issues: [],
          domId: "builder-traits",
          onAnswer: () => undefined,
          embedded: true,
        } as unknown as BuilderFieldProps)}
      />
    </NextIntlClientProvider>,
  );

/** Opening tag of the first element of the given tag name. */
const tag = (html: string, name: string) => {
  const start = html.indexOf(`<${name}`);
  return start < 0 ? "" : html.slice(start, html.indexOf(">", start) + 1);
};

describe("ValueField long text — FR-ruleset-character-builder (Fields)", () => {
  it("nominal: a long text has no resize handle, like the sheet text cards", () => {
    const textarea = tag(render(true), "textarea");

    expect(textarea).toContain("resize-none");
    expect(textarea).toContain('id="builder-traits"');
  });

  it("edge: it keeps at least four lines and still grows with its text", () => {
    const textarea = tag(render(true), "textarea");

    expect(textarea).toContain("min-h-24");
    expect(textarea).toContain('rows="4"');
    expect(textarea).toContain("field-sizing-content");
  });

  it("failure guard: a short text stays a one-line input, without textarea", () => {
    const html = render(false);

    expect(tag(html, "textarea")).toBe("");
    expect(tag(html, "input")).toContain('id="builder-traits"');
  });
});
