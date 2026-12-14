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
    // The skill name is followed by its sheet help (FR-character-field-help).
    expect(html).toMatch(
      /italic text-white">Perception<\/span>(?:<button[^>]*data-slot="field-help"[\s\S]*?<\/button>)?<span[^>]*title="Elfe"[^>]*>Elfe<\/span>/,
    );
    expect(html).toContain('data-mastery="2"');
    // Not mastered: the empty sheet pastille, like everywhere else in the app, read « non maîtrisée ».
    expect(html).toMatch(/aria-label="non maîtrisée"[^>]*data-mastery="0"/);
  });

  it("failure: a skill list without rows renders an empty list, no source line", () => {
    const html = render(<MasteryListField {...props(base({ masteries: [] }))} />);

    expect(html).toContain("Tes compétences");
    expect(html).not.toContain("<li");
  });
});

describe("skills recap, read only — FR-ruleset-character-builder (Skills page: read-only recap)", () => {
  const recap = (masteries: EvaluatedField["masteries"]) =>
    render(
      <MasteryListField
        {...props(
          base({
            label: "Récapitulatif de tes compétences",
            help: "Lecture seule : tes choix se font dans les cartes ci-dessus.",
            masteries,
          }),
        )}
      />,
    );
  /** Markup of the row of `label`. */
  const row = (html: string, label: string) => {
    const start = html.lastIndexOf("<li", html.indexOf(`>${label}</span>`));
    return html.slice(start, html.indexOf("</li>", start));
  };

  it("nominal: titled as a recap with its read-only sentence; a mastered skill keeps its blue pastille and sources", () => {
    const html = recap([
      { entry: skill("athletics", "Athlétisme", "athletics"), level: 1, sources: ["Soldat"] },
      { entry: skill("stealth", "Discrétion", "stealth"), level: 0, sources: [] },
    ]);

    expect(html).toContain("Récapitulatif de tes compétences");
    expect(html).toContain("Lecture seule : tes choix se font dans les cartes ci-dessus.");
    expect(row(html, "Athlétisme")).toContain('data-mastery="1"');
    expect(row(html, "Athlétisme")).toContain('aria-label="Niveau de maîtrise 1"');
    expect(row(html, "Athlétisme")).toContain(">Soldat</span>");
  });

  it("edge: an expertise shows the level-2 pastille; a skill not mastered is muted, with the empty pastille", () => {
    const html = recap([
      { entry: skill("stealth", "Discrétion", "stealth"), level: 2, sources: ["Roublard"] },
      { entry: skill("arcana", "Arcanes", "arcana"), level: 0, sources: [] },
    ]);

    expect(row(html, "Discrétion")).toContain('data-mastery="2"');
    expect(row(html, "Arcanes")).toContain('text-muted-foreground">Arcanes</span>');
    expect(row(html, "Arcanes")).toContain('data-mastery="0"');
    expect(row(html, "Arcanes")).toContain('aria-label="non maîtrisée"');
  });

  it("failure guard: every row has a pastille, and none has a hover style, a pointer cursor nor a focusable element besides its help", () => {
    const html = recap([
      { entry: skill("athletics", "Athlétisme", "athletics"), level: 1, sources: ["Soldat"] },
      { entry: skill("arcana", "Arcanes", "arcana"), level: 0, sources: [] },
    ]);
    const list = html.slice(html.indexOf("<ul"), html.indexOf("</ul>"));

    // The only focus stops are the sheet help buttons of the skills (FR-character-field-help).
    const withoutHelp = list.replace(/<button[^>]*data-slot="field-help"[\s\S]*?<\/button>/g, "");
    expect(withoutHelp).not.toMatch(/hover:|cursor-pointer|tabindex|<button|<input/);
    expect(list.match(/<li/g)).toHaveLength(2);
    expect(list.match(/data-mastery=/g)).toHaveLength(2);
  });
});
