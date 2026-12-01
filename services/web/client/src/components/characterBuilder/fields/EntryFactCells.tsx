"use client";

import { Fragment } from "react";
import { SKILL_ICONS } from "@/components/character/skillIcons";
import { FACT_CELL_CLASS } from "@/components/character/tabContents/shared/factCell";
import { useDistanceUnit } from "@/hooks/useDistanceUnit";
import { factCellSpans, formatEntryFact } from "@/lib/characterBuilder/entryFacts";
import type { EntryFact } from "@/lib/rulesetEngine/types";
import { cn } from "@/lib/utils";

/**
 * Technical summary of an entry (`entryFacts`) as sheet fact cells (docs/design.md §5.3): small muted label above its
 * value, two columns in fact order with no hole, distances in the user's unit. Used by the option details (ⓘ) and the
 * `entryOverview` page. A skill value is preceded by its sheet icon (decorative), so players learn the Chariot icons.
 * @see FR-ruleset-character-builder — Web builder UI (details popover, entryOverview, Skill icons in facts)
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
          <dd className="wrap-break-word text-sm text-white">
            {hasSkillIcon(facts[index]) ? <SkillFactValue fact={facts[index]} /> : texts[index]}
          </dd>
        </div>
      ))}
    </dl>
  );
}

const skillIcon = (sheetKey?: string) => (sheetKey ? SKILL_ICONS[sheetKey] : undefined);

const hasSkillIcon = (fact: EntryFact) => fact.format === "keys" && fact.items.some((item) => skillIcon(item.sheetKey));

/** Skills of a fact, each with its sheet icon, separated by commas like the text value. */
function SkillFactValue({ fact }: { fact: EntryFact }) {
  const items = fact.items.filter((item) => item.label);
  return (
    <>
      {items.map((item, index) => {
        const Icon = skillIcon(item.sheetKey);
        return (
          <Fragment key={`${item.label}-${index}`}>
            <span className="inline-flex items-center gap-1 whitespace-nowrap">
              {Icon ? (
                <Icon
                  className="size-3.5 shrink-0 text-white/60"
                  aria-hidden="true"
                />
              ) : null}
              {item.label}
              {index < items.length - 1 ? "," : null}
            </span>{" "}
          </Fragment>
        );
      })}
    </>
  );
}
