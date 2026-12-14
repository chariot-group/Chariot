import { allocationTotalFieldIds } from "@/lib/characterBuilder/abilityAllocation";
import type { EvaluatedCard, EvaluatedField, EvaluatedPage } from "@/lib/rulesetEngine/types";

/**
 * Layout of a builder page: step cards grouping fields, standalone fields, column spans.
 * @see FR-ruleset-character-builder — Web builder UI (Layout)
 */

export type FieldGroup = { card?: EvaluatedCard; fields: EvaluatedField[] };

/**
 * Fields of a page in display order: the step cards group their fields (at the place of their first field), every
 * other field stands alone; computed totals shown in an allocation table are left out.
 */
export function groupPageFields(page: Pick<EvaluatedPage, "fields" | "cards">): FieldGroup[] {
  const hidden = allocationTotalFieldIds(page.fields);
  const visible = page.fields.filter((field) => !hidden.has(field.id));
  const groups: FieldGroup[] = [];
  const placed = new Set<string>();
  for (const field of visible) {
    if (placed.has(field.id)) continue;
    const card = page.cards.find((candidate) => candidate.fields.includes(field.id));
    if (!card) {
      groups.push({ fields: [field] });
      continue;
    }
    const fields = visible.filter((candidate) => card.fields.includes(candidate.id));
    fields.forEach((candidate) => placed.add(candidate.id));
    groups.push({ card, fields });
  }
  return groups;
}

export type FieldWidth = "short" | "long" | "full";

/**
 * Width of a field in a step card: short inputs (`number`, `text`, `computed`), long texts (`multiline`), or the
 * full width (choice lists, ability allocation, spells, summary).
 */
export function fieldWidth(field: EvaluatedField): FieldWidth {
  if (field.type !== "number" && field.type !== "text" && field.type !== "computed") return "full";
  return field.config?.multiline === true ? "long" : "short";
}

/**
 * Consecutive fields of the same width, in order: each run starts a new row, so a long text never shares a row with
 * short inputs (rows of uneven height).
 */
export function fieldRuns(fields: EvaluatedField[]): EvaluatedField[][] {
  const runs: EvaluatedField[][] = [];
  for (const field of fields) {
    const last = runs[runs.length - 1];
    if (last && fieldWidth(last[0]) === fieldWidth(field)) last.push(field);
    else runs.push([field]);
  }
  return runs;
}

/**
 * Fields of a card wrap as many per row as the card allows and grow to fill their row, so no row keeps a hole (same
 * wrap as the Combat tab action items). On a phone, a basis wider than half the card puts each field on its own row.
 * @see FR-ruleset-character-builder — Web builder UI (Field widths), docs/design.md §5.3.2
 */
export const FIELD_WIDTH_CLASS: Record<FieldWidth, string> = {
  short: "min-w-0 grow basis-56",
  long: "min-w-0 grow basis-[28rem]",
  full: "min-w-0 basis-full",
};
