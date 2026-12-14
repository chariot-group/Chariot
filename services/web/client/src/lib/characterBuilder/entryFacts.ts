import type { EntryFact } from "@/lib/rulesetEngine/types";

/** Distance formatter of the user (sheet conversion): feet → « 9m », or « 9m (30ft) » with both units. */
export type FormatDistance = (feet: number) => string;

/**
 * Text of a fact line in the option details: « Dextérité +2, Charisme +1 », « 9m », « Vision dans le noir (18m) »,
 * « d10 », « Commun, Elfique », « Finesse, Lancer (6m/18m) ».
 * @see FR-ruleset-character-builder — Web builder UI (details popover, entryFacts)
 */
export function formatEntryFact(fact: EntryFact, formatDistance: FormatDistance): string {
  return fact.items
    .map((item) => {
      switch (fact.format) {
        case "bonuses":
          return `${item.label} ${(item.value ?? 0) > 0 ? "+" : ""}${item.value ?? 0}`;
        case "distance":
          return item.value !== undefined ? formatDistance(item.value) : "";
        case "keyDistances":
          return item.value !== undefined ? `${item.label} (${formatDistance(item.value)})` : (item.label ?? "");
        case "keyParams":
          if (item.range) return `${item.label} (${formatDistance(item.range[0])}/${formatDistance(item.range[1])})`;
          return item.detail ? `${item.label} (${item.detail})` : (item.label ?? "");
        default:
          return item.label ?? "";
      }
    })
    .filter(Boolean)
    .join(", ");
}

/** A fact value up to this length can share its row with another short one in the option details. */
export const SHORT_FACT_LENGTH = 22;

/**
 * Which fact cells take the full row of the two-column details grid, keeping the fact order: a long value, or a short
 * one that cannot pair with the next (next one long, or none), so no row keeps a hole.
 */
export function factCellSpans(texts: string[]): boolean[] {
  const spans: boolean[] = [];
  let column = 0;
  texts.forEach((text, index) => {
    const short = text.length <= SHORT_FACT_LENGTH;
    const next = texts[index + 1];
    const wide = !short || (column === 0 && (next === undefined || next.length > SHORT_FACT_LENGTH));
    spans.push(wide);
    column = wide ? 0 : (column + 1) % 2;
  });
  return spans;
}
