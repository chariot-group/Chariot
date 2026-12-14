"use client";

import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import type { BuilderAnswers } from "@/lib/rulesetEngine/types";
import { cn } from "@/lib/utils";

/** Square icon-only button below `sm` (level-up summary footer, guest sheet page footer). */
export const COMPACT_BUTTON_CLASS = "max-sm:w-9 max-sm:flex-none max-sm:basis-auto max-sm:px-0";

/** True once the player has given at least one answer (a chosen ruleset alone is nothing to lose). */
export function hasBuilderProgress(answers: BuilderAnswers) {
  return Object.values(answers).some((answer) => answer !== undefined && answer !== null);
}

/**
 * « Cancel » of the builder: it drops the whole progress, so it is red (`destructive`) and asks for confirmation
 * once an answer was given. « Continuer la création » or Escape keeps the builder as it was. In level-up mode the
 * saved draft is kept: only the changes made since opening are dropped.
 * @see FR-ruleset-character-builder — Web builder UI (Progress, « Cancel »)
 * @see FR-character-level-up-draft — Builder in level-up mode
 */
export function BuilderCancelButton({
  answers,
  onCancel,
  className,
  mode = "creation",
  compact = false,
}: {
  answers: BuilderAnswers;
  onCancel: () => void;
  mode?: "creation" | "levelUp";
  /** Layout only (width in the footer bar). */
  className?: string;
  /** Below `sm`: icon only, the label stays as accessible name (docs/design.md, icon-only responsive buttons). */
  compact?: boolean;
}) {
  const t = useTranslations("characterBuilder");
  const confirmKey = mode === "levelUp" ? "levelUp.cancelConfirm" : "cancelConfirm";
  const button = (
    <Button
      type="button"
      variant="destructive"
      className={cn(compact && COMPACT_BUTTON_CLASS, className)}
      onClick={hasBuilderProgress(answers) ? undefined : onCancel}>
      {compact ? (
        <>
          <X
            aria-hidden="true"
            className="sm:hidden"
          />
          <span className="max-sm:sr-only">{t("cancel")}</span>
        </>
      ) : (
        t("cancel")
      )}
    </Button>
  );
  if (!hasBuilderProgress(answers)) return button;
  return (
    <ConfirmDialog
      title={t(`${confirmKey}.title`)}
      description={t(`${confirmKey}.description`)}
      confirmLabel={t(`${confirmKey}.confirm`)}
      cancelLabel={t(`${confirmKey}.keep`)}
      onConfirm={onCancel}>
      {button}
    </ConfirmDialog>
  );
}
