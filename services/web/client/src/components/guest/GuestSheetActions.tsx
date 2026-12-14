"use client";

import { FileDown, Save, ScrollText } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { COMPACT_BUTTON_CLASS } from "@/components/characterBuilder/BuilderCancelButton";

interface GuestSheetActionsProps {
  authenticated: boolean;
  /** The guest sheet knows its ruleset (the builder can reopen it). */
  canEdit: boolean;
  /** Id of the text explaining that editing needs an account (visitor without an account only). */
  editDescriptionId: string;
  onEdit: () => void;
  onDownload: () => void;
  onSave: () => void;
}

/**
 * Footer actions of the guest sheet page. One line on a phone: « Modifier avec l'assistant » and « Télécharger en
 * PDF » are icon-only (labels kept as accessible names), the save action keeps its label, cut with « … » if needed.
 * One icon per action: builder icon to edit, save icon to save, with or without an account.
 * @see FR-character-builder-guest — Guest sheet page
 */
export function GuestSheetActions({
  authenticated,
  canEdit,
  editDescriptionId,
  onEdit,
  onDownload,
  onSave,
}: GuestSheetActionsProps) {
  const t = useTranslations("guestCharacter");

  return (
    <div className="flex items-center justify-end gap-2 sm:flex-wrap">
      <Button
        type="button"
        variant="secondary"
        className={COMPACT_BUTTON_CLASS}
        disabled={!canEdit}
        aria-describedby={authenticated ? undefined : editDescriptionId}
        onClick={onEdit}>
        <ScrollText aria-hidden="true" />
        <span className="max-sm:sr-only">{t("editWithBuilder")}</span>
      </Button>
      <Button
        type="button"
        variant="secondary"
        className={COMPACT_BUTTON_CLASS}
        aria-haspopup="dialog"
        onClick={onDownload}>
        <FileDown aria-hidden="true" />
        <span className="max-sm:sr-only">{t("download")}</span>
      </Button>
      <Button
        type="button"
        variant="primary"
        className="min-w-0 max-sm:flex-1"
        onClick={onSave}>
        <Save aria-hidden="true" />
        <span className="truncate">{authenticated ? t("saveToAccount") : t("signIn")}</span>
      </Button>
    </div>
  );
}
