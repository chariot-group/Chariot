import type { EvaluatedGrant } from "@/lib/rulesetEngine/types";

/** Entry type of the skills in a ruleset: their choices are shown with the sheet mastery pastilles. */
export const SKILL_ENTRY_TYPE = "skill";
/** Sheet mastery level of a proficient skill. */
const PROFICIENCY = 2;

/**
 * Mastery level a skill grant gives to each chosen skill: the value of its `set` effect on `{key}` (2 proficiency,
 * 3 expertise), proficiency when it has none. `undefined` for a grant that is not a skill choice.
 * @see FR-ruleset-character-builder — Web builder UI (Skill choices)
 */
export function skillGrantMastery(grant: Pick<EvaluatedGrant, "fromType" | "effects">): number | undefined {
  if (grant.fromType !== SKILL_ENTRY_TYPE) return undefined;
  const effect = grant.effects.find(
    (candidate) => candidate.op === "set" && candidate.target.includes("{key}") && typeof candidate.value === "number",
  );
  return typeof effect?.value === "number" ? effect.value : PROFICIENCY;
}
