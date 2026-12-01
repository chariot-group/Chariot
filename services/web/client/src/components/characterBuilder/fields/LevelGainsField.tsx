"use client";

import { useTranslations } from "next-intl";
import { BuilderCard } from "@/components/characterBuilder/BuilderCard";
import { EntryFactCells } from "@/components/characterBuilder/fields/EntryFactCells";
import { OverviewFeatureList } from "@/components/characterBuilder/fields/OverviewFeatureList";
import type { BuilderFieldProps } from "@/components/characterBuilder/builderFieldTypes";
import { FACT_CELL_CLASS } from "@/components/character/tabContents/shared/factCell";
import { formatLevelGainFact, isLevelGainsEmpty } from "@/lib/characterBuilder/levelGains";

/**
 * `levelGains`: read-only card « Ce que tu gagnes au niveau n » at the top of a level page, so the player reads what
 * the level brings even without any choice: progression facts (« Bonus de maîtrise +2 → +3 », « Dé de vie d10 »), the
 * class taken for the first time (multiclass) with its facts, then every feature gained on this page. Nothing to fill.
 * @see FR-ruleset-character-builder — Web builder UI (Fields: levelGains)
 */
export function LevelGainsField({ field, domId }: BuilderFieldProps) {
  const t = useTranslations("characterBuilder.levelGains");
  const gains = field.gains;
  const headingId = `${domId}-heading`;
  return (
    <BuilderCard
      headingId={headingId}
      title={field.label}>
      {!gains || isLevelGainsEmpty(gains) ? (
        <p className="text-sm text-muted-foreground">{t("empty")}</p>
      ) : (
        <>
          {gains.facts.length ? (
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3">
              {gains.facts.map((fact) => (
                <div
                  key={fact.id}
                  className={FACT_CELL_CLASS}>
                  <dt className="text-[0.7rem] font-semibold uppercase tracking-wider text-muted-foreground">
                    {fact.label}
                  </dt>
                  <dd className="wrap-break-word text-sm text-white">{formatLevelGainFact(fact)}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          {gains.entries.map(({ entry, facts }) => (
            <section
              key={`${entry.type}-${entry.key}`}
              aria-labelledby={`${domId}-${entry.key}`}
              className="flex min-w-0 flex-col gap-2 border-t border-border pt-3">
              <h4
                id={`${domId}-${entry.key}`}
                className="text-sm font-semibold text-primary-light">
                {t("newEntry", { name: entry.label })}
              </h4>
              {entry.description ? (
                <p className="whitespace-pre-wrap wrap-break-word text-sm text-muted-foreground">{entry.description}</p>
              ) : null}
              {facts.length ? <EntryFactCells facts={facts} /> : null}
            </section>
          ))}
          {gains.features.length ? (
            <OverviewFeatureList
              features={gains.features}
              headingId={`${domId}-features`}
            />
          ) : null}
        </>
      )}
    </BuilderCard>
  );
}
