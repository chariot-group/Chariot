import type { Player } from "@/types/character";
import type { BuilderAnswers } from "@/lib/rulesetEngine/types";

/** Builder-only markers of a chosen spell (`source` Codex/manual, `codexId`), not part of the sheet. */
const BUILDER_SPELL_KEYS = ["source", "codexId"];

export function withoutBuilderSpellKeys(spellcasting: unknown): unknown {
  if (!Array.isArray(spellcasting)) return spellcasting;
  return spellcasting.map((block) => {
    if (typeof block !== "object" || block === null || !Array.isArray((block as { spells?: unknown }).spells)) {
      return block;
    }
    const spells = (block as { spells: unknown[] }).spells.map((spell) =>
      typeof spell === "object" && spell !== null
        ? Object.fromEntries(Object.entries(spell).filter(([key]) => !BUILDER_SPELL_KEYS.includes(key)))
        : spell,
    );
    return { ...block, spells };
  });
}

/**
 * Turns the sheet projected by the engine into a `Player` draft for the creation form.
 * The form, not the builder, saves the character. The builder answers travel with the draft, with the level they
 * cover (the projected level), so a later level-up can replay them.
 *
 * @see FR-ruleset-character-builder — Web builder UI (End of the builder)
 * @see FR-character-level-up-draft — Stored builder choices
 */
export function buildPlayerDraftFromSheet(
  sheet: Record<string, unknown>,
  groupId?: string | null,
  rulesetId?: string | null,
  builderAnswers?: BuilderAnswers | null,
): Partial<Player> {
  const projectedLevel = Number((sheet.progression as { level?: unknown } | undefined)?.level);
  const builderLevel = Number.isInteger(projectedLevel) && projectedLevel >= 1 ? projectedLevel : null;
  return {
    ...(sheet as Partial<Player>),
    ...(sheet.spellcasting !== undefined
      ? { spellcasting: withoutBuilderSpellKeys(sheet.spellcasting) as Partial<Player>["spellcasting"] }
      : {}),
    // The creation form sends `groups` as ids (CharacterWriteData).
    groups: (groupId ? [groupId] : []) as unknown as Partial<Player>["groups"],
    // The created character keeps the ruleset it was built with (FR-game-system — Ruleset reference).
    ...(rulesetId ? { rulesetId } : {}),
    ...(builderAnswers && builderLevel ? { builderAnswers, builderLevel } : {}),
  };
}
