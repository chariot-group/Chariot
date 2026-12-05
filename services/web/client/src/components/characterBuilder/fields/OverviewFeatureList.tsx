"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import ListRow, { RowSummary } from "@/components/character/tabContents/shared/listCard/ListRow";
import { Accordion } from "@/components/ui/accordion";
import type { OverviewFeature } from "@/lib/rulesetEngine/types";

/**
 * « Capacités et traits » of a builder overview: one plain row per feature (docs/design.md §5.3: rows inside a card,
 * never nested cards) with its label, the level it is gained at, its parent (« via Champion ») and full description.
 * With `collapsible` (Overview page), the rows are the sheet list rows (`ListRow`): collapsed to the name and a muted
 * summary (level · via …), the description shown on demand; several rows may be open at once. A feature without
 * description stays a plain row (nothing to open).
 * @see FR-ruleset-character-builder — Web builder UI (Fields: entryOverview, levelGains)
 */
export function OverviewFeatureList({
  features,
  headingId,
  collapsible = false,
}: {
  features: OverviewFeature[];
  headingId: string;
  collapsible?: boolean;
}) {
  const t = useTranslations("characterBuilder.overview");
  const [open, setOpen] = useState<string[]>([]);
  const rowKey = (feature: OverviewFeature) => `${feature.type}-${feature.key}`;
  const summary = (feature: OverviewFeature) => [
    ...(typeof feature.level === "number" ? [t("level", { level: feature.level })] : []),
    ...(feature.via ? [t("via", { name: feature.via })] : []),
  ];
  return (
    <section
      aria-labelledby={headingId}
      className="flex min-w-0 flex-col gap-2 border-t border-border pt-3">
      <h4
        id={headingId}
        className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {t("features")}
      </h4>
      {collapsible ? (
        <Accordion
          type="multiple"
          value={open}
          onValueChange={setOpen}
          className="flex min-w-0 flex-col">
          {features.map((feature) =>
            feature.description ? (
              <ListRow
                key={rowKey(feature)}
                value={rowKey(feature)}
                name={feature.label}
                meta={summary(feature)}
                triggerLabel={feature.label}
                isOpen={open.includes(rowKey(feature))}
                contentClassName="text-sm text-muted-foreground sm:text-sm">
                <p className="whitespace-pre-wrap wrap-break-word">{feature.description}</p>
              </ListRow>
            ) : (
              <div
                key={rowKey(feature)}
                className="flex min-w-0 flex-col gap-1 border-b border-border px-2 py-2.5">
                <span className="text-sm font-semibold leading-tight text-white sm:text-base">{feature.label}</span>
                <RowSummary parts={summary(feature)} />
              </div>
            ),
          )}
        </Accordion>
      ) : (
        <ul className="flex min-w-0 flex-col">
          {features.map((feature) => (
            <li
              key={rowKey(feature)}
              className="flex min-w-0 flex-col gap-1 rounded-[10px] px-2 py-2 transition-colors hover:bg-gray-middle-light/50">
              <p className="flex min-w-0 flex-wrap items-baseline gap-x-2 text-sm">
                <span className="font-medium text-white">{feature.label}</span>
                {typeof feature.level === "number" ? (
                  <span className="text-xs text-muted-foreground">{t("level", { level: feature.level })}</span>
                ) : null}
                {feature.via ? (
                  <span className="text-xs italic text-muted-foreground">{t("via", { name: feature.via })}</span>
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
      )}
    </section>
  );
}
