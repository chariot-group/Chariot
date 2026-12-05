"use client";

import { useTranslations } from "next-intl";
import { BuilderCard } from "@/components/characterBuilder/BuilderCard";
import { EntryFactCells } from "@/components/characterBuilder/fields/EntryFactCells";
import { OverviewFeatureList } from "@/components/characterBuilder/fields/OverviewFeatureList";
import type { BuilderFieldProps } from "@/components/characterBuilder/builderFieldTypes";

/**
 * `entryOverview`: read-only transition page explaining everything a chosen entry implies (e.g. the class): its
 * description, its `entryFacts` shown in `overview`, then « Capacités et traits » — every feature reached at the chosen
 * level (subclass features included), as collapsed rows (name, level) opening on its full description. Nothing to fill.
 * @see FR-ruleset-character-builder — Web builder UI (Fields: entryOverview)
 */
export function EntryOverviewField({ field, domId }: BuilderFieldProps) {
  const t = useTranslations("characterBuilder.overview");
  const blocks = field.overview ?? [];
  if (!blocks.length) return <p className="text-sm text-muted-foreground">{t("empty")}</p>;
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {blocks.map(({ entry, facts, features }) => {
        const headingId = `${domId}-${entry.key}`;
        return (
          <BuilderCard
            key={entry.key}
            headingId={headingId}
            title={entry.label}>
            {entry.description ? (
              <p className="whitespace-pre-wrap wrap-break-word text-sm md:text-base">{entry.description}</p>
            ) : null}
            {facts.length ? <EntryFactCells facts={facts} /> : null}
            {features.length ? (
              <OverviewFeatureList
                features={features}
                headingId={`${headingId}-features`}
                collapsible
              />
            ) : null}
          </BuilderCard>
        );
      })}
    </div>
  );
}
