"use client";

/** @see FR-character-sheet-pdf-export */

import * as React from "react";
import { AlertCircle, CloudUpload, FileDown, Loader2, Moon, Sun } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import type { NPC, Player } from "@/types/character";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useCharacterSheetPdfExport, type CharacterSheetPdfTarget } from "@/hooks/useCharacterSheetPdfExport";
import type { CharacterSheetPdfTheme } from "@/lib/characterSheetPdf/themes";
import { cn } from "@/lib/utils";
import { readAppliedTheme } from "@/lib/theme";
import { TurnstileWidget, type TurnstileHandle } from "@/components/guest/TurnstileWidget";

interface ExportCharacterSheetPdfDialogProps {
  character: Player | NPC | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sessionCode?: string | null;
  playerName?: string;
  /**
   * Guest sheet (FR-character-builder-guest): stores the sheet before the PDF and returns the sheet and the page its
   * QR code opens. When it fails, no PDF is generated and the dialog offers to retry. It receives the Turnstile token
   * of the dialog (`null` without a site key), required by the API to create a guest sheet (Anti-abuse).
   */
  prepareExport?: (humanToken: string | null) => Promise<{ character: Player; target: CharacterSheetPdfTarget }>;
  /** Short note shown above the actions (e.g. the guest sheet is saved online by the download). */
  notice?: string;
  /** Called once the PDF is downloaded. */
  onExported?: () => void;
}

export function ExportCharacterSheetPdfDialog({
  character,
  open,
  onOpenChange,
  sessionCode,
  playerName,
  prepareExport,
  notice,
  onExported,
}: ExportCharacterSheetPdfDialogProps) {
  const t = useTranslations("characterDetail.pdfExport");
  const locale = useLocale();
  const turnstile = React.useRef<TurnstileHandle>(null);
  const [theme, setTheme] = React.useState<CharacterSheetPdfTheme>("dark");
  const { exportSheet, isExporting } = useCharacterSheetPdfExport({ sessionCode, playerName });
  const [isPreparing, setIsPreparing] = React.useState(false);
  const [prepareFailed, setPrepareFailed] = React.useState(false);
  const busy = isExporting || isPreparing;

  // Preselect the theme the app currently displays (FR-character-sheet-pdf-export, Interaction).
  React.useEffect(() => {
    if (open) {
      setTheme(readAppliedTheme());
      setPrepareFailed(false);
    }
  }, [open]);

  const handleExport = async () => {
    if (!character || busy) return;
    if (prepareExport) {
      setIsPreparing(true);
      setPrepareFailed(false);
      let prepared: Awaited<ReturnType<typeof prepareExport>>;
      try {
        prepared = await prepareExport((await turnstile.current?.takeToken()) ?? null);
      } catch {
        // No PDF whose QR code leads nowhere (FR-character-builder-guest).
        setPrepareFailed(true);
        return;
      } finally {
        setIsPreparing(false);
      }
      const exported = await exportSheet(prepared.character, theme, prepared.target);
      onOpenChange(false);
      if (exported) onExported?.();
      return;
    }
    await exportSheet(character, theme);
    onOpenChange(false);
  };

  const displayName = character
    ? [character.firstname, character.lastname]
        .map((p) => (typeof p === "string" ? p.trim() : ""))
        .filter(Boolean)
        .join(" ")
    : "";

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}>
      <DialogContent
        aria-busy={busy}
        className="w-[calc(100%-1.5rem)] max-w-sm">
        <DialogHeader>
          <DialogTitle>{t("dialogTitle")}</DialogTitle>
          <DialogDescription>
            {displayName ? t("dialogDescription", { name: displayName }) : t("dialogDescriptionGeneric")}
          </DialogDescription>
        </DialogHeader>

        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-semibold text-white mb-1">{t("themeLegend")}</legend>
          <div className="grid grid-cols-1 gap-2">
            <button
              type="button"
              onClick={() => setTheme("dark")}
              aria-pressed={theme === "dark"}
              className={cn(
                "flex cursor-pointer items-center gap-2 rounded-[15px] border px-3 py-2.5 text-left transition-colors focus-visible:ring-2 focus-visible:ring-primary",
                theme === "dark"
                  ? "border-primary bg-primary/20"
                  : "border-white/15 bg-gray-middle-light hover:bg-gray",
              )}>
              <Moon
                className="size-5 shrink-0 text-blue"
                aria-hidden="true"
              />
              <span>
                <span className="block text-sm font-semibold text-white">{t("themeDark")}</span>
                <span className="block text-xs text-white/70">{t("themeDarkHint")}</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => setTheme("light")}
              aria-pressed={theme === "light"}
              className={cn(
                "flex cursor-pointer items-center gap-2 rounded-[15px] border px-3 py-2.5 text-left transition-colors focus-visible:ring-2 focus-visible:ring-primary",
                theme === "light"
                  ? "border-primary bg-primary/20"
                  : "border-white/15 bg-gray-middle-light hover:bg-gray",
              )}>
              <Sun
                className="size-5 shrink-0 text-yellow"
                aria-hidden="true"
              />
              <span>
                <span className="block text-sm font-semibold text-white">{t("themeLight")}</span>
                <span className="block text-xs text-white/70">{t("themeLightHint")}</span>
              </span>
            </button>
          </div>
        </fieldset>

        {notice ? (
          <p className="flex items-start gap-2 text-sm text-white/80">
            <CloudUpload
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>{notice}</span>
          </p>
        ) : null}

        {prepareExport && open ? (
          <TurnstileWidget
            ref={turnstile}
            locale={locale}
          />
        ) : null}

        {prepareFailed ? (
          <p
            role="alert"
            className="flex items-start gap-2 text-sm text-destructive">
            <AlertCircle
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            <span>{t("guestStoreError")}</span>
          </p>
        ) : null}

        <DialogFooter>
          <Button
            type="button"
            variant="secondary"
            onClick={() => onOpenChange(false)}
            disabled={busy}>
            {t("cancel")}
          </Button>
          <Button
            type="button"
            onClick={() => void handleExport()}
            disabled={!character || busy}
            aria-busy={busy}
            aria-label={prepareFailed ? t("retry") : t("exportAria")}>
            {busy ? (
              <Loader2
                className="size-4 animate-spin"
                aria-hidden="true"
              />
            ) : (
              <FileDown
                className="size-4"
                aria-hidden="true"
              />
            )}
            {busy ? t("exporting") : prepareFailed ? t("retry") : t("export")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
