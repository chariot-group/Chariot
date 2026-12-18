"use client";

import { Info } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import type { SheetImportIgnored } from "@/lib/characterBuilder/sheetImport";

type LevelUpUncertainNoteProps = {
  /** Sheet values the rules do not know, left out of the level-up, each with what it is (race, background…). */
  ignored: SheetImportIgnored[];
  className?: string;
};

/**
 * Information notice of a level-up rebuilt from the sheet: the character was created without the builder or edited
 * with data Chariot does not handle, so some values of the new level may be uncertain.
 * @see FR-character-level-up-draft — Character without stored answers
 */
export function LevelUpUncertainNote({ ignored, className }: LevelUpUncertainNoteProps) {
  const t = useTranslations("characterBuilder.levelUp.uncertain");
  return (
    <div
      role="note"
      className={cn(
        "flex min-w-0 items-start gap-2 rounded-[10px] border border-on-white/15 bg-card p-3 text-sm text-muted-foreground",
        className,
      )}>
      <Info
        className="mt-0.5 size-4 shrink-0"
        aria-hidden="true"
      />
      <div className="flex min-w-0 flex-col gap-1">
        <p>{t("text")}</p>
        {ignored.length ? (
          <>
            <p>{t("ignoredTitle")}</p>
            <ul className="flex list-disc flex-col gap-0.5 pl-5">
              {ignored.map((item) => (
                <li
                  key={`${item.type}:${item.value}`}
                  className="break-words">
                  {t("ignoredItem", { kind: item.type, value: item.value })}
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </div>
    </div>
  );
}
