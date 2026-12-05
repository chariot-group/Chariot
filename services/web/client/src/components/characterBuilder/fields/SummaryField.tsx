"use client";

import { Pencil } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { FACT_CELL_CLASS, FACT_LABEL_CLASS } from "@/components/character/tabContents/shared/factCell";
import { BuilderCard } from "@/components/characterBuilder/BuilderCard";
import { useBuilderPhoto } from "@/components/characterBuilder/BuilderPhotoContext";
import { MediaAvatar } from "@/components/media/MediaAvatar";
import { BUILDER_PHOTO_ENTITY } from "@/lib/characterBuilder/builderPhoto";
import type { BuilderFieldProps } from "@/components/characterBuilder/builderFieldTypes";
import { pageRecap, summaryAbilities } from "@/lib/characterBuilder/summaryRecap";
import type { Player } from "@/types/character";

/** Field types with nothing to recall in the summary. */
const READ_ONLY_FIELD_TYPES: readonly string[] = ["summary", "entryOverview", "masteryList"];

/**
 * `summary`: one card per builder page recalling its answers with a « Modify » button opening the page, then the
 * sheet card computed from the projected `Player` sheet (the form opened next lets the player change everything).
 * @see FR-ruleset-character-builder — Web builder UI (Fields: summary)
 */
export function SummaryField({ evaluation, page: summaryPage, entryLabel, onGoToPage }: BuilderFieldProps) {
  const t = useTranslations("characterBuilder.summary");
  const tPhoto = useTranslations("characterBuilder.photo");
  const { photo } = useBuilderPhoto();
  const sheet = evaluation.sheet as Partial<Player> & Record<string, unknown>;
  const stats = (sheet.stats ?? {}) as Partial<Player["stats"]> & Record<string, unknown>;
  const scores = (stats.abilityScores ?? {}) as Record<string, number>;
  // Abilities come from the ruleset (the allocation field config), never from a list written in code.
  const abilities = summaryAbilities(evaluation.pages);

  return (
    <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-2">
      {evaluation.pages
        // Read-only pages (summary, entryOverview transition) have nothing to recall.
        .filter(
          (page) =>
            page.key !== summaryPage.key && page.fields.some((field) => !READ_ONLY_FIELD_TYPES.includes(field.type)),
        )
        .map((page) => {
          const rows = pageRecap(page, entryLabel);
          // The photo is a file kept by the builder, not an answer: recalled apart from the rows.
          const avatarField = page.fields.find((field) => field.type === "avatar");
          const headingId = `builder-summary-${page.key.replace(/[^A-Za-z0-9_-]/g, "-")}`;
          return (
            <BuilderCard
              key={page.key}
              headingId={headingId}
              title={page.title}
              aside={
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={t("modifyPage", { page: page.title })}
                  onClick={() => onGoToPage(page.key)}>
                  <Pencil aria-hidden="true" />
                  {t("modify")}
                </Button>
              }>
              {avatarField ? (
                <dl className="text-sm">
                  <div className="grid min-w-0 grid-cols-1 items-center gap-x-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                    <dt className="text-muted-foreground">{avatarField.label}</dt>
                    <dd className="flex min-w-0 items-center gap-3">
                      {photo ? (
                        <MediaAvatar
                          scope="character"
                          entityId={BUILDER_PHOTO_ENTITY}
                          size="sheet"
                          enabled={false}
                          overrideSrc={photo.previewUrl}
                          alt={tPhoto("preview")}
                          fillContainer
                          className="aspect-[4/5] w-12 shrink-0"
                        />
                      ) : (
                        <span className="text-muted-foreground">{tPhoto("none")}</span>
                      )}
                    </dd>
                  </div>
                </dl>
              ) : null}
              {rows.length ? (
                <dl className="flex flex-col gap-1.5 text-sm">
                  {rows.map((row) => (
                    <div
                      key={row.key}
                      className="grid min-w-0 grid-cols-1 gap-x-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                      <dt className="text-muted-foreground">{row.label}</dt>
                      <dd className="whitespace-pre-wrap wrap-break-word text-white">{row.value}</dd>
                    </div>
                  ))}
                </dl>
              ) : avatarField ? null : (
                <p className="text-sm text-muted-foreground">{t("noAnswer")}</p>
              )}
            </BuilderCard>
          );
        })}

      <BuilderCard
        headingId="builder-summary-sheet"
        title={t("sheet")}>
        {abilities.length ? (
          <dl className="grid grid-cols-3 gap-x-4 gap-y-3 @md:grid-cols-6">
            {abilities.map((ability) => (
              <div
                key={ability}
                className={FACT_CELL_CLASS}>
                <dt className={FACT_LABEL_CLASS}>{entryLabel(ability)}</dt>
                <dd className="text-lg font-semibold text-white">{scores[ability] ?? "—"}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        <dl className="grid grid-cols-3 gap-x-4 gap-y-3 border-t border-border pt-3">
          {[
            { label: t("hitPoints"), value: stats.maxHitPoints },
            { label: t("armorClass"), value: stats.armorClass },
            { label: t("proficiencyBonus"), value: stats.proficiencyBonus },
          ].map(({ label, value }) => (
            <div
              key={label}
              className={FACT_CELL_CLASS}>
              <dt className={FACT_LABEL_CLASS}>{label}</dt>
              <dd className="text-lg font-semibold text-white">{String(value ?? "—")}</dd>
            </div>
          ))}
        </dl>
      </BuilderCard>
    </div>
  );
}
