/**
 * Typing in a builder `number` field: the text being typed (the draft) is shown while the field has the focus, even
 * empty, so a starting value (e.g. the class levels, 1) can be erased and replaced; once the focus leaves, the field
 * shows the evaluated value again (its starting value when left empty).
 * @see FR-ruleset-character-builder — Web builder UI (Fields: Typing a number)
 */

/** Answer of a typed text: a finite number, or no answer for an empty or invalid text. */
export function numberAnswer(raw: string): number | undefined {
  if (raw.trim() === "") return undefined;
  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : undefined;
}

/** Text shown in the field: the draft while typing (`null` once the focus has left), else the evaluated value. */
export function numberFieldText(draft: string | null, value: string): string {
  return draft ?? value;
}
