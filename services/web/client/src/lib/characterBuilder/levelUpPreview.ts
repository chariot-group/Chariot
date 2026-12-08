import { evaluateBuilder } from "@/lib/rulesetEngine/engine";
import { mergeAnswers } from "@/lib/rulesetEngine/catalog";
import { incompletePages } from "@/lib/characterBuilder/builderNavigation";
import { computeLevelUpGains, type LevelUpGains } from "@/lib/characterBuilder/levelUpGains";
import type { BuilderAnswers, BuilderRuleset, RulesetEntry, RulesetLocale } from "@/lib/rulesetEngine/types";
import type { Player } from "@/types/character";

export type LevelUpPlan =
  | { ok: true; gains: LevelUpGains; builderAnswers: BuilderAnswers }
  /** The draft no longer fills the level pages (ruleset changed): it must be resumed in the builder. */
  | { ok: false };

/**
 * Evaluates the stored answers at their level (`before`) and with the draft at the next one (`after`), then the gains
 * added to the current sheet and the answers to store once applied.
 * @see FR-character-level-up-draft — Applying
 */
export function planLevelUp(input: {
  ruleset: BuilderRuleset;
  entries: RulesetEntry[];
  locale: RulesetLocale;
  savedAnswers: BuilderAnswers;
  draftAnswers: BuilderAnswers;
  baseLevel: number;
  character: Partial<Player>;
}): LevelUpPlan {
  const { ruleset, entries, locale, savedAnswers, draftAnswers, baseLevel, character } = input;
  const before = evaluateBuilder({
    ruleset,
    entries,
    answers: savedAnswers,
    context: { mode: "creation", locale, targetLevel: baseLevel },
  });
  const after = evaluateBuilder({
    ruleset,
    entries,
    answers: draftAnswers,
    savedAnswers,
    context: { mode: "levelUp", locale, currentLevel: baseLevel, targetLevel: baseLevel + 1 },
  });
  if (incompletePages(after).length) return { ok: false };
  return {
    ok: true,
    gains: computeLevelUpGains(before.sheet, after.sheet, character),
    builderAnswers: mergeAnswers(savedAnswers, draftAnswers),
  };
}
