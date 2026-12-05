"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import type { BuilderAnswers } from "@/lib/rulesetEngine/types";

/** True once the player has given at least one answer (a chosen ruleset alone is nothing to lose). */
export function hasBuilderProgress(answers: BuilderAnswers) {
  return Object.values(answers).some((answer) => answer !== undefined && answer !== null);
}

/**
 * « Cancel » of the builder: it drops the whole progress, so it is red (`destructive`) and asks for confirmation
 * once an answer was given. « Continuer la création » or Escape keeps the builder as it was.
 * @see FR-ruleset-character-builder — Web builder UI (Progress, « Cancel »)
 */
export function BuilderCancelButton({
  answers,
  onCancel,
  className,
}: {
  answers: BuilderAnswers;
  onCancel: () => void;
  /** Layout only (width in the footer bar). */
  className?: string;
}) {
  const t = useTranslations("characterBuilder");
  const button = (
    <Button
      type="button"
      variant="destructive"
      className={className}
      onClick={hasBuilderProgress(answers) ? undefined : onCancel}>
      {t("cancel")}
    </Button>
  );
  if (!hasBuilderProgress(answers)) return button;
  return (
    <ConfirmDialog
      title={t("cancelConfirm.title")}
      description={t("cancelConfirm.description")}
      confirmLabel={t("cancelConfirm.confirm")}
      cancelLabel={t("cancelConfirm.keep")}
      onConfirm={onCancel}>
      {button}
    </ConfirmDialog>
  );
}
