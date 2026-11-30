"use client";

import { FACT_CELL_CLASS } from "@/components/character/tabContents/shared/factCell";
import { useDistanceUnit } from "@/hooks/useDistanceUnit";
import { factCellSpans, formatEntryFact } from "@/lib/characterBuilder/entryFacts";
import type { EntryFact } from "@/lib/rulesetEngine/types";
import { cn } from "@/lib/utils";

/**
 * Technical summary of an entry (`entryFacts`) as sheet fact cells (docs/design.md §5.3): small muted label above its
 * value, two columns in fact order with no hole, distances in the user's unit. Used by the option details (ⓘ) and the
 * `entryOverview` page.
 * @see FR-ruleset-character-builder — Web builder UI (details popover, entryOverview)
 */
export function EntryFactCells({ facts, className }: { facts: EntryFact[]; className?: string }) {
  const { displayFt, unitLabel, secondaryFt, secondaryUnitLabel } = useDistanceUnit();
  const formatDistance = (feet: number) =>
    `${displayFt(feet)}${unitLabel}${secondaryFt ? ` (${secondaryFt(feet)}${secondaryUnitLabel})` : ""}`;
  const texts = facts.map((fact) => formatEntryFact(fact, formatDistance));
  return (
    <dl className={cn("grid grid-cols-2 gap-x-4 gap-y-2", className)}>
      {factCellSpans(texts).map((wide, index) => (
        <div
          key={facts[index].id}
          className={cn(FACT_CELL_CLASS, wide && "col-span-2")}>
          <dt className="text-[0.7rem] font-semibold uppercase tracking-wider text-muted-foreground">
            {facts[index].label}
          </dt>
          <dd className="wrap-break-word text-sm text-white">{texts[index]}</dd>
        </div>
      ))}
    </dl>
  );
}
