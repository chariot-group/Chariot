import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";
import messages from "@/../messages/fr.json";
import type { BuilderFieldProps } from "@/components/characterBuilder/builderFieldTypes";
import { CheckboxField } from "@/components/characterBuilder/fields/CheckboxField";
import type { BuilderIssue, EvaluatedField } from "@/lib/rulesetEngine/types";

/**
 * `checkbox` builder field: a real labelled checkbox (« Multiclasser à ce niveau »), its help linked to it.
 * @see FR-ruleset-character-builder — Multiclass in creation (Multiclasser à ce niveau), Accessibility
 */

const field = (value: boolean): EvaluatedField => ({
  id: "multiclass",
  type: "checkbox",
  label: "Multiclasser à ce niveau",
  help: "Prendre ce niveau dans une autre classe.",
  required: false,
  locked: false,
  suggestion: null,
  value,
  answered: value,
});

const render = (value: boolean, embedded = true, issues: BuilderIssue[] = []) =>
  renderToStaticMarkup(
    <NextIntlClientProvider
      locale="fr"
      messages={messages}>
      <CheckboxField
        {...({
          field: field(value),
          issues,
          domId: "builder-multiclass",
          embedded,
          onAnswer: () => undefined,
        } as unknown as BuilderFieldProps)}
      />
    </NextIntlClientProvider>,
  );

describe("CheckboxField — FR-ruleset-character-builder (Multiclasser à ce niveau)", () => {
  it("nominal: a labelled checkbox, unchecked, its help linked through aria-describedby", () => {
    const html = render(false);

    expect(html).toContain('role="checkbox"');
    expect(html).toContain('aria-checked="false"');
    expect(html).toContain('<label for="builder-multiclass"');
    expect(html).toContain(">Multiclasser à ce niveau</label>");
    expect(html).toMatch(/aria-describedby="[^"]*builder-multiclass-help/);
    expect(html).toContain("Prendre ce niveau dans une autre classe.");
  });

  it("edge: checked, the card takes the selected state; alone on its page, it is its own titled card", () => {
    expect(render(true)).toContain('aria-checked="true"');
    expect(render(true)).toContain("bg-primary/15");
    expect(render(false, false)).toContain('id="builder-multiclass-title"');
  });

  it("failure guard: an error marks the checkbox invalid", () => {
    const html = render(false, true, [
      { code: "invalid-value", severity: "error", stepId: "level-up", fieldId: "multiclass" },
    ]);

    expect(html).toContain('aria-invalid="true"');
  });
});
