import { readFieldAnswer, setFieldAnswer } from "@/lib/characterBuilder/builderAnswers";
import type { BuilderAnswers, EvaluatedSelectSlot, ResolvedEntry } from "@/lib/rulesetEngine/types";

/**
 * Answers of a `selectSlots` card: several select fields shown as one checkbox list, filled in slot order (the first
 * option checked is the first slot, e.g. the starting class).
 * @see FR-ruleset-character-builder — Multiclass in creation
 */

const slotKey = (answers: BuilderAnswers, slot: EvaluatedSelectSlot, index?: number) => {
  const value = readFieldAnswer(answers, slot.select, index);
  return typeof value === "string" && value !== "" ? value : undefined;
};

/** Option key chosen in each slot, in slot order (`undefined` for an empty slot). */
export function slotKeys(
  answers: BuilderAnswers,
  slots: readonly EvaluatedSelectSlot[],
  index?: number,
): (string | undefined)[] {
  return slots.map((slot) => slotKey(answers, slot, index));
}

/** Checks an option: it fills the first empty slot (nothing changes when it is already chosen or every slot is full). */
export function checkSlotOption(
  answers: BuilderAnswers,
  slots: readonly EvaluatedSelectSlot[],
  key: string,
  index?: number,
): BuilderAnswers {
  const keys = slotKeys(answers, slots, index);
  if (keys.includes(key)) return answers;
  const empty = keys.findIndex((candidate) => candidate === undefined);
  if (empty < 0) return answers;
  return setFieldAnswer(answers, slots[empty].select, index, key);
}

/**
 * Unchecks an option: the next slots move up one slot with their field answers (unchecking the starting class makes
 * the second class, with its levels, the starting class) and the last slot is cleared.
 */
export function uncheckSlotOption(
  answers: BuilderAnswers,
  slots: readonly EvaluatedSelectSlot[],
  key: string,
  index?: number,
): BuilderAnswers {
  const from = slotKeys(answers, slots, index).indexOf(key);
  if (from < 0) return answers;
  let next = answers;
  for (let slot = from; slot < slots.length; slot += 1) {
    const source = slots[slot + 1];
    const target = slots[slot];
    const ids = [
      [target.select, source?.select],
      ...target.fields.map((fieldId, position) => [fieldId, source?.fields[position]]),
    ] as const;
    next = ids.reduce(
      (current, [targetId, sourceId]) =>
        setFieldAnswer(current, targetId, index, sourceId ? readFieldAnswer(answers, sourceId, index) : undefined),
      next,
    );
  }
  return next;
}

/**
 * Options of the checkbox list: those of the first slot (every class, with its recommended abilities as hint, kept
 * when the option is checked); an option without hint takes the first hint a later slot gives it.
 */
export function slotOptions(optionsBySlot: ResolvedEntry[][]): ResolvedEntry[] {
  const [first = [], ...others] = optionsBySlot;
  return first.map((option) => {
    if (option.hint) return option;
    const hint = others.flat().find((candidate) => candidate.key === option.key && candidate.hint)?.hint;
    return hint ? { ...option, hint } : option;
  });
}

/**
 * Unchecks every slot option (« Réinitialiser » of the card): the slots and their fields are emptied.
 * @see FR-ruleset-character-builder — Web builder UI (Reset a choice)
 */
export function clearSlotOptions(
  answers: BuilderAnswers,
  slots: readonly EvaluatedSelectSlot[],
  index?: number,
): BuilderAnswers {
  let next = answers;
  for (const key of slotKeys(answers, slots, index)) {
    if (key !== undefined) next = uncheckSlotOption(next, slots, key, index);
  }
  return next;
}
