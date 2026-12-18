import levelUpService from "@/services/LevelUpService";
import type { BuilderAnswers } from "@/lib/rulesetEngine/types";

/**
 * Builder answers to copy to a duplicate of a player (never its draft). The answers are only readable by the owner:
 * anyone else, a character created without the builder or a failed read gives none, and the copy is then a
 * character without builder answers.
 * @see FR-character-level-up-draft — Stored builder choices
 * @see FR-character-duplicate
 */
export async function builderAnswersToCopy(
  characterId: string,
  getStatus: typeof levelUpService.getStatus = (id) => levelUpService.getStatus(id),
): Promise<{ builderAnswers: BuilderAnswers; builderLevel: number } | Record<string, never>> {
  try {
    const status = await getStatus(characterId);
    return status.builderAnswers && status.builderLevel
      ? { builderAnswers: status.builderAnswers, builderLevel: status.builderLevel }
      : {};
  } catch {
    return {};
  }
}
