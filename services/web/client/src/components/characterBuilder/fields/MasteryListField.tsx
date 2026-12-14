"use client";

import { useTranslations } from "next-intl";
import { SKILL_ICONS } from "@/components/character/skillIcons";
import { BuilderFieldFrame } from "@/components/characterBuilder/BuilderCard";
import type { BuilderFieldProps } from "@/components/characterBuilder/builderFieldTypes";
import { cn } from "@/lib/utils";
import { MasteryIcon } from "@/components/character/StatIcons";
import { builderFieldHelp } from "@/components/characterBuilder/BuilderFieldHelp";
import { CharacterFieldHelp } from "@/components/character/fieldHelp/CharacterFieldHelp";
import { skillHelpId } from "@/lib/characterFieldHelp";

/**
 * `masteryList` (Skills page): every catalog entry of the configured type as a sheet row — icon, label, mastery
 * pastille — with where its mastery comes from. A read-only recap, said under the title (field `help`): the choices sit
 * in the grant cards of the page. A skill not mastered is muted and shows the empty sheet pastille, like everywhere
 * else in the app; no row has a hover, a pointer or a focus stop, so the pastille never reads as a radio button.
 * @see FR-ruleset-character-builder — Web builder UI (Skills page: read-only recap)
 */
export function MasteryListField({ field, domId, embedded }: BuilderFieldProps) {
  const t = useTranslations("characterBuilder");
  const rows = field.masteries ?? [];
  return (
    <BuilderFieldFrame
      embedded={embedded}
      headingId={`${domId}-title`}
      title={field.label}
      titleHelp={builderFieldHelp(field)}
      subtitle={field.help}>
      <ul className="@container grid min-w-0 grid-cols-1 gap-x-4 sm:grid-cols-2 xl:grid-cols-3">
        {rows.map(({ entry, level, sources }) => {
          const Icon = typeof entry.data.sheetKey === "string" ? SKILL_ICONS[entry.data.sheetKey] : undefined;
          const mastered = level > 0;
          return (
            <li
              key={entry.key}
              className="flex min-w-0 items-center gap-2 rounded-[10px] px-2 py-1.5">
              {Icon ? (
                <Icon
                  className={cn("size-4 shrink-0", mastered ? "text-white/60" : "text-muted-foreground/60")}
                  aria-hidden="true"
                />
              ) : null}
              {/* Source on the same line as the label: every row keeps the same height. */}
              <span className="flex min-w-0 flex-1 items-baseline gap-2">
                <span className={cn("shrink-0 text-sm", mastered ? "italic text-white" : "text-muted-foreground")}>
                  {entry.label}
                </span>
                {/* Per-skill sheet help, from the skill's sheet key (FR-character-field-help). */}
                {typeof entry.data.sheetKey === "string" && skillHelpId(entry.data.sheetKey) ? (
                  <CharacterFieldHelp
                    field={skillHelpId(entry.data.sheetKey)!}
                    label={entry.label}
                    className="self-center"
                  />
                ) : null}
                {sources.length ? (
                  <span
                    className="min-w-0 truncate text-xs text-muted-foreground"
                    title={sources.join(" · ")}>
                    {sources.join(" · ")}
                  </span>
                ) : null}
              </span>
              <span
                role="img"
                aria-label={mastered ? t("masteryLevel", { level }) : t("notMastered")}
                className="flex shrink-0"
                data-mastery={level}>
                <MasteryIcon
                  level={level}
                  accentColor="blue"
                />
              </span>
            </li>
          );
        })}
      </ul>
    </BuilderFieldFrame>
  );
}
