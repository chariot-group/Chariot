import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";
import messages from "@/../messages/fr.json";
import { MasteryListField } from "@/components/characterBuilder/fields/MasteryListField";
import type { BuilderFieldProps } from "@/components/characterBuilder/builderFieldTypes";
import type { EvaluatedField } from "@/lib/rulesetEngine/types";

/**
 * Skills list of the grouped creation pages.
 * @see FR-ruleset-character-builder — Skills page
 */

const base = (extra: Partial<EvaluatedField>): EvaluatedField => ({
  id: "list",
  type: "masteryList",
  label: "Tes compétences",
  required: false,
  locked: false,
  suggestion: null,
  value: null,
  answered: false,
  ...extra,
});

const render = (node: React.ReactNode) =>
  renderToStaticMarkup(
    <NextIntlClientProvider
      locale="fr"
      messages={messages}>
      {node}
    </NextIntlClientProvider>,
  );

const props = (field: EvaluatedField) =>
  ({ field, domId: "builder-skills-list", embedded: false }) as BuilderFieldProps;

const skill = (key: string, label: string, sheetKey: string) => ({
  type: "skill",
  key,
  label,
  tags: [],
  data: { sheetKey },
});

describe("grouped creation pages — FR-ruleset-character-builder", () => {
  it("nominal: the skills list shows every skill as a sheet row, acquired ones in italics with their source", () => {
    const html = render(
      <MasteryListField
        {...props(
          base({
            masteries: [
              { entry: skill("perception", "Perception", "perception"), level: 2, sources: ["Elfe"] },
              { entry: skill("athletics", "Athlétisme", "athletics"), level: 0, sources: [] },
            ],
          }),
        )}
      />,
    );

    expect(html).toContain("Tes compétences");
    expect(html).toContain("lucide-eye");
    // Label and source on one line (same row height everywhere).
    expect(html).toMatch(/italic">Perception<\/span><span[^>]*title="Elfe"[^>]*>Elfe<\/span>/);
    expect(html).toContain('data-mastery="2"');
    expect(html).toContain('data-mastery="0"');
    expect(html).toContain('alt="Niveau de maîtrise 0"');
  });

  it("failure: a skill list without rows renders an empty list, no source line", () => {
    const html = render(<MasteryListField {...props(base({ masteries: [] }))} />);

    expect(html).toContain("Tes compétences");
    expect(html).not.toContain("<li");
  });
});
