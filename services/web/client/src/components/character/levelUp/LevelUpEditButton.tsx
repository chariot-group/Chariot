"use client";

import React, { useState } from "react";
import { Check, ChevronDown, ChevronUp, FilePen, SquarePen, Trash2, TrendingUp } from "lucide-react";
import { useTranslations } from "next-intl";
import EditCharacterLabel from "@/components/character/EditCharacterLabel";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { MAX_CHARACTER_LEVEL, type LevelUpStatus } from "@/services/LevelUpService";

type LevelUpEditButtonProps = {
  /** Main part: the manual edit, unchanged. */
  onEdit: () => void;
  /** Status of the owner; `null` while loading. */
  status: LevelUpStatus | null;
  /** The status could not be loaded: the level-up items stay visible, disabled with the reason. */
  statusError?: boolean;
  /** Global level shown on the sheet (`progression.level`): the menu offers `level + 1`. */
  characterLevel: number;
  onPrepare: () => void;
  onPreview: () => void;
  onDeleteDraft: () => Promise<void>;
  /** Layout of the whole split button in the footer bar. */
  className?: string;
  /** Receives the arrow button, to give the focus back after the preview dialog. */
  arrowRef?: React.Ref<HTMLButtonElement>;
};

/** At the maximum level no level-up is offered at all (not even disabled). */
function isAtMaxLevel(status: LevelUpStatus | null, characterLevel: number | null | undefined) {
  return status?.unavailableReason === "max-level" || Number(characterLevel) >= MAX_CHARACTER_LEVEL;
}

/**
 * The arrow part is shown unless the character is at the maximum level without a leftover draft to delete
 * (a single « Modifier » button then).
 */
export function hasLevelUpMenu(status: LevelUpStatus | null, characterLevel: number | null | undefined) {
  return !isAtMaxLevel(status, characterLevel) || Boolean(status?.draft);
}

/** Next level of a character: its global level + 1. */
export function nextLevelOf(characterLevel: number | null | undefined) {
  return Math.max(1, Math.floor(Number(characterLevel) || 1)) + 1;
}

/**
 * Joined split button (docs/design.md §5.2.1, like the sheet tabs): one rounded frame, square inner corners and a
 * hairline divider; both parts keep the `primary` fill.
 */
const SPLIT_FRAME_CLASS = "inline-flex min-w-0 items-stretch overflow-hidden rounded-[13px] border border-frame";
const SPLIT_PART_CLASS = "rounded-none border-0 focus-visible:ring-inset focus-visible:ring-offset-0";

/**
 * « Modifier » split button of the sheet footer: the main part keeps the manual edit; the arrow opens the level-up
 * menu (prepare, resume, apply, delete the draft). While the status loads or fails the items are disabled with the
 * reason; at the maximum level only a leftover draft can be deleted.
 * @see FR-character-level-up-draft — Entry point (split button)
 */
export function LevelUpEditButton({
  onEdit,
  status,
  statusError = false,
  characterLevel,
  onPrepare,
  onPreview,
  onDeleteDraft,
  className,
  arrowRef,
}: LevelUpEditButtonProps) {
  const t = useTranslations("characterDetail");
  const tLevelUp = useTranslations("characterDetail.levelUp");
  const [confirmDelete, setConfirmDelete] = useState(false);
  // The arrow points up (the menu opens above the footer bar) and down while the menu is shown.
  const [menuOpen, setMenuOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const level = nextLevelOf(characterLevel);
  const draft = status?.draft ?? null;
  const atMaxLevel = isAtMaxLevel(status, characterLevel);
  // Not loaded yet (or failed): the items are shown disabled with a reason, never a wrong level.
  const reasonText = !status ? (statusError ? tLevelUp("statusError") : tLevelUp("statusLoading")) : null;
  const draftReady = Boolean(draft && !draft.stale && !atMaxLevel);
  const arrowLabel = draftReady
    ? tLevelUp("moreOptionsDraft", { level: level })
    : tLevelUp("moreOptions");

  const reasonLine = (id: string) =>
    reasonText ? (
      <span
        id={id}
        className="block text-xs text-muted-foreground">
        {reasonText}
      </span>
    ) : null;

  return (
    <>
      <div
        role="group"
        aria-label={t("editCharacter")}
        className={cn(SPLIT_FRAME_CLASS, className)}>
        <Button
          type="button"
          onClick={onEdit}
          variant="primary"
          align="start"
          className={cn(SPLIT_PART_CLASS, "min-w-0 flex-1")}
          aria-label={t("editCharacter")}>
          <SquarePen aria-hidden="true" />
          <EditCharacterLabel />
        </Button>
        <DropdownMenu
          open={menuOpen}
          onOpenChange={setMenuOpen}>
          <DropdownMenuTrigger asChild>
            <Button
              ref={arrowRef}
              type="button"
              variant="primary"
              className={cn(SPLIT_PART_CLASS, "shrink-0 border-l border-on-white/15 px-2.5")}
              aria-label={arrowLabel}>
              {menuOpen ? <ChevronDown aria-hidden="true" /> : <ChevronUp aria-hidden="true" />}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="min-w-60">
            {draft ? (
              <>
                {atMaxLevel ? null : (
                  <>
                <DropdownMenuItem
                  disabled={!draftReady}
                  aria-describedby={reasonText ? "level-up-reason-resume" : undefined}
                  className="items-start"
                  onSelect={onPrepare}>
                  <FilePen
                    className="mt-0.5"
                    aria-hidden="true"
                  />
                  <span>
                    {tLevelUp("resume", { level: level })}
                    {reasonLine("level-up-reason-resume")}
                    {draft.stale ? (
                      <span className="block text-xs text-muted-foreground">{tLevelUp("staleDraft")}</span>
                    ) : null}
                  </span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  disabled={!draftReady}
                  onSelect={onPreview}>
                  <Check aria-hidden="true" />
                  {tLevelUp("apply", { level: level })}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                  </>
                )}
                <DropdownMenuItem
                  variant="destructive"
                  onSelect={() => setConfirmDelete(true)}>
                  <Trash2 aria-hidden="true" />
                  {tLevelUp("deleteDraft")}
                </DropdownMenuItem>
              </>
            ) : (
              <DropdownMenuItem
                disabled={Boolean(reasonText)}
                aria-describedby={reasonText ? "level-up-reason-prepare" : undefined}
                className="items-start"
                onSelect={onPrepare}>
                <TrendingUp
                  className="mt-0.5"
                  aria-hidden="true"
                />
                <span>
                  {tLevelUp("prepare", { level: level })}
                  {reasonLine("level-up-reason-prepare")}
                </span>
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <Dialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}>
        <DialogContent className={cn("rounded-[15px] bg-card sm:max-w-sm")}>
          <DialogHeader>
            <DialogTitle>{tLevelUp("deleteConfirm.title", { level: level })}</DialogTitle>
            <DialogDescription>{tLevelUp("deleteConfirm.description")}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button
                type="button"
                variant="secondary">
                {tLevelUp("deleteConfirm.cancel")}
              </Button>
            </DialogClose>
            <Button
              type="button"
              variant="destructive"
              disabled={deleting}
              onClick={async () => {
                setDeleting(true);
                try {
                  await onDeleteDraft();
                  setConfirmDelete(false);
                } finally {
                  setDeleting(false);
                }
              }}>
              {tLevelUp("deleteConfirm.confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
