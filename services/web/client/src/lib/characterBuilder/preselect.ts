import type { BuilderAnswers, BuilderRuleset, RulesetEntry } from "@/lib/rulesetEngine/types";

/**
 * Builder pre-selection by URL (`?race=&class=&background=`), for links that open the builder on a given choice.
 * Data only: a parameter fills the creation `entitySelect` field whose source is the same catalog type.
 * @see FR-ruleset-character-builder — Pre-selection by URL
 */
export const PRESELECT_PARAMS = ["race", "class", "background"] as const;

export type BuilderPreselect = Partial<Record<(typeof PRESELECT_PARAMS)[number], string>>;

/** The pre-selection parameters of an address (`null` when there is none). */
export function readPreselect(search: string): BuilderPreselect | null {
  const params = new URLSearchParams(search);
  const preselect: BuilderPreselect = {};
  for (const name of PRESELECT_PARAMS) {
    const value = params.get(name)?.trim();
    if (value) preselect[name] = value;
  }
  return Object.keys(preselect).length ? preselect : null;
}

/** The same address without the pre-selection parameters (history replaced once they are applied or ignored). */
export function withoutPreselect(href: string): string {
  const url = new URL(href);
  for (const name of PRESELECT_PARAMS) url.searchParams.delete(name);
  return `${url.pathname}${url.search}${url.hash}`;
}

/** Answers for the valid parameters; an unknown key, a key of another type or a type no field selects is ignored. */
export function preselectAnswers(
  ruleset: Pick<BuilderRuleset, "flow">,
  entries: RulesetEntry[],
  preselect: BuilderPreselect,
): BuilderAnswers {
  const answers: BuilderAnswers = {};
  for (const [type, key] of Object.entries(preselect)) {
    const field = ruleset.flow.steps
      .filter((step) => step.modes.includes("creation") && !step.repeat)
      .flatMap((step) => step.fields)
      .find((candidate) => candidate.type === "entitySelect" && candidate.source?.type === type);
    if (!field || field.id in answers) continue;
    if (!entries.some((entry) => entry.type === type && entry.key === key)) continue;
    answers[field.id] = key;
  }
  return answers;
}
