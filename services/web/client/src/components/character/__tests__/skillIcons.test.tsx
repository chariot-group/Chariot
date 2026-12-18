import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it } from "vitest";
import messages from "@/../messages/fr.json";
import { SKILL_ICONS } from "@/components/character/skillIcons";
import SkillsNpc from "@/components/character/tabContents/general/shared/SkillsNpc";
import type { Stats } from "@/types/character";

/**
 * One skill icon table for the sheet and the builder.
 * @see FR-character-universal-fields, FR-ruleset-character-builder — Skill choices
 */

const SHEET_SKILLS = [
  "athletics",
  "acrobatics",
  "sleightHand",
  "stealth",
  "arcana",
  "history",
  "investigation",
  "nature",
  "religion",
  "animalHandling",
  "insight",
  "medicine",
  "perception",
  "survival",
  "deception",
  "intimidation",
  "performance",
  "persuasion",
];

describe("SKILL_ICONS", () => {
  it("nominal: every sheet skill has its icon", () => {
    expect(Object.keys(SKILL_ICONS).sort()).toEqual([...SHEET_SKILLS].sort());
  });

  it("edge: an unknown skill key has no icon", () => {
    expect(SKILL_ICONS.homebrew).toBeUndefined();
  });

  it("nominal: the NPC sheet still shows the shared icons", () => {
    const html = renderToStaticMarkup(
      <NextIntlClientProvider
        locale="fr"
        messages={messages}>
        <SkillsNpc stats={{ abilityScores: {}, masteries: {} } as unknown as Stats} />
      </NextIntlClientProvider>,
    );

    expect(html).toContain("lucide-footprints");
    expect(html).toContain("lucide-eye");
  });
});
