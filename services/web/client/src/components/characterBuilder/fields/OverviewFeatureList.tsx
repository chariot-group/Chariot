"use client";

import { useTranslations } from "next-intl";
import type { OverviewFeature } from "@/lib/rulesetEngine/types";

/**
 * « Capacités et traits » of a builder overview: one plain row per feature (docs/design.md §5.3: rows inside a card,
 * never nested cards) with its label, the level it is gained at, its parent (« via Champion ») and full description.
 * @see FR-ruleset-character-builder — Web builder UI (Fields: entryOverview, levelGains)
 */
export function OverviewFeatureList({ features, headingId }: { features: OverviewFeature[]; headingId: string }) {
  const t = useTranslations("characterBuilder.overview");
  return (
    <section
      aria-labelledby={headingId}
      className="flex min-w-0 flex-col gap-2 border-t border-border pt-3">
      <h4
        id={headingId}
        className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {t("features")}
      </h4>
      <ul className="flex min-w-0 flex-col">
        {features.map((feature) => (
          <li
            key={`${feature.type}-${feature.key}`}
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
              <p className="whitespace-pre-wrap wrap-break-word text-sm text-muted-foreground">{feature.description}</p>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
