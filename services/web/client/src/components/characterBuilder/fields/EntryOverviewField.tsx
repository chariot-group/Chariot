"use client";

import { useTranslations } from "next-intl";
import { BuilderCard } from "@/components/characterBuilder/BuilderCard";
import { EntryFactCells } from "@/components/characterBuilder/fields/EntryFactCells";
import type { BuilderFieldProps } from "@/components/characterBuilder/builderFieldTypes";

/**
 * `entryOverview`: read-only transition page explaining everything a chosen entry implies (e.g. the class): its
 * description, its `entryFacts` shown in `overview`, then « Capacités et traits » — every feature reached at the chosen
 * level (subclass features included), with its level and full description, as plain rows. Nothing to fill.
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
              <p className="whitespace-pre-wrap wrap-break-word text-sm text-muted-foreground">{entry.description}</p>
            ) : null}
            {facts.length ? <EntryFactCells facts={facts} /> : null}
            {features.length ? (
              <section
                aria-labelledby={`${headingId}-features`}
                className="flex min-w-0 flex-col gap-1 border-t border-border pt-3">
                <h4
                  id={`${headingId}-features`}
                  className="text-sm font-semibold text-primary-light">
                  {t("features")}
                </h4>
                <ul className="flex min-w-0 flex-col">
                  {features.map((feature) => (
                    <li
                      key={`${feature.type}-${feature.key}`}
                      className="flex min-w-0 flex-col gap-1 rounded-[10px] px-2 py-2 transition-colors hover:bg-gray-middle-light/50">
                      <p className="flex min-w-0 flex-wrap items-baseline gap-x-2 text-sm">
                        <span className="font-medium text-white">{feature.label}</span>
                        {feature.level !== undefined ? (
                          <span className="text-xs text-muted-foreground">{t("level", { level: feature.level })}</span>
                        ) : null}
                        {feature.via ? (
                          <span className="text-xs italic text-muted-foreground">
                            {t("via", { name: feature.via })}
                          </span>
                        ) : null}
                      </p>
                      {feature.description ? (
                        <p className="whitespace-pre-wrap wrap-break-word text-sm text-muted-foreground">
                          {feature.description}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </BuilderCard>
        );
      })}
    </div>
  );
}
