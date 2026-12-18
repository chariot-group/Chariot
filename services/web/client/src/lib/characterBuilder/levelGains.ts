import type { LevelGainFact, LevelGainFactFormat } from "@/lib/rulesetEngine/types";

/** One value of a progression fact: « d10 », « +3 », « 2 ». */
export function formatLevelGainValue(format: LevelGainFactFormat, value: number | string): string {
  if (format === "die") return `d${value}`;
  if (format === "bonus" && typeof value === "number") return `${value >= 0 ? "+" : ""}${value}`;
  return String(value);
}

/**
 * Text of a `levelGains` progression fact: its value, or « previous → value » when it changed (« +2 → +3 »).
 * @see FR-ruleset-character-builder — Web builder UI (Fields: levelGains)
 */
export function formatLevelGainFact(fact: LevelGainFact): string {
  const value = formatLevelGainValue(fact.format, fact.value);
  return fact.previous === undefined ? value : `${formatLevelGainValue(fact.format, fact.previous)} → ${value}`;
}

/** Whether a level brings nothing to show (no feature, no new entry, no fact). */
export function isLevelGainsEmpty(gains: { entries: unknown[]; features: unknown[]; facts: unknown[] } | undefined) {
  return !gains || (!gains.entries.length && !gains.features.length && !gains.facts.length);
}
