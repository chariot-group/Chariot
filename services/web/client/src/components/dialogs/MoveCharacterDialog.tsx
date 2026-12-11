"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectSeparator, SelectTrigger, SelectValue } from "@/components/ui/select";
import { NameLabelField } from "@/components/dialogs/NameLabelField";
import { Loader2, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { Group } from "@/types/campaign";
import { moveCharacterToGroup } from "@/lib/moveCharacterToGroup";
import {
  MOVE_NEW_GROUP_VALUE,
  moveCharacterToNewOrExistingGroup,
  resolveMoveTarget,
} from "@/lib/moveCharacterToNewOrExistingGroup";
import { isNameLabelValidationError } from "@/lib/nameLabel";
import { showToast } from "@/lib/toast";
import GroupService from "@/services/GroupService";

interface MoveCharacterDialogProps {
  character: { _id: string; firstname: string; lastname: string } | null;
  campaignId: string | null;
  currentGroupId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onMoved?: () => void | Promise<void>;
  onMovedToGroup?: (targetGroupId: string) => void | Promise<void>;
}

export type MoveTargetGroup = Group & { isArchived: boolean };

export function filterMoveTargetGroups(groups: MoveTargetGroup[], currentGroupId: string): MoveTargetGroup[] {
  return groups.filter((group) => group._id !== currentGroupId);
}

export function sortMoveTargetGroups(groups: MoveTargetGroup[]): MoveTargetGroup[] {
  return [...groups].sort((left, right) => {
    if (left.isArchived !== right.isArchived) {
      return left.isArchived ? 1 : -1;
    }

    return left.label.localeCompare(right.label, undefined, { sensitivity: "base" });
  });
}

export async function fetchMoveTargetGroups(campaignId: string): Promise<MoveTargetGroup[]> {
  const [activeGroups, archivedGroups] = await Promise.all([
    GroupService.getAllGroupsByCampaign(campaignId, "active"),
    GroupService.getAllGroupsByCampaign(campaignId, "archived"),
  ]);

  return sortMoveTargetGroups([
    ...activeGroups.map((group) => ({ ...group, isArchived: false })),
    ...archivedGroups.map((group) => ({ ...group, isArchived: true })),
  ]);
}

export function MoveCharacterDialog({
  character,
  campaignId,
  currentGroupId,
  open,
  onOpenChange,
  onMoved,
  onMovedToGroup,
}: MoveCharacterDialogProps) {
  const t = useTranslations("sidebar");
  const tCommon = useTranslations("common");
  const [targetGroups, setTargetGroups] = React.useState<MoveTargetGroup[]>([]);
  const [isLoadingGroups, setIsLoadingGroups] = React.useState(false);
  const [selectedGroupId, setSelectedGroupId] = React.useState<string | null>(null);
  const [newGroupName, setNewGroupName] = React.useState("");
  const [newGroupNameServerError, setNewGroupNameServerError] = React.useState(false);
  const [isMoving, setIsMoving] = React.useState(false);

  const availableGroups = React.useMemo(
    () => filterMoveTargetGroups(targetGroups, currentGroupId),
    [currentGroupId, targetGroups],
  );
  const hasOtherGroups = availableGroups.length > 0;
  // No other group, or « Créer un groupe » chosen: the GM names the new group (FR-sidebar-context-actions).
  const createsGroup = !isLoadingGroups && (!hasOtherGroups || selectedGroupId === MOVE_NEW_GROUP_VALUE);
  const moveTarget = resolveMoveTarget({ selectedValue: selectedGroupId, hasOtherGroups, newGroupName });

  React.useEffect(() => {
    // Keep the loaded groups while the dialog fades out: clearing them would flash the « no other group » state.
    if (!open) return;
    if (!campaignId) {
      setTargetGroups([]);
      return;
    }

    let mounted = true;
    const loadTargetGroups = async () => {
      setIsLoadingGroups(true);
      try {
        const groups = await fetchMoveTargetGroups(campaignId);
        if (mounted) {
          setTargetGroups(groups);
        }
      } catch (error) {
        console.error("Error loading target groups for move:", error);
        if (mounted) {
          setTargetGroups([]);
        }
      } finally {
        if (mounted) {
          setIsLoadingGroups(false);
        }
      }
    };

    void loadTargetGroups();
    return () => {
      mounted = false;
    };
  }, [campaignId, open]);

  React.useEffect(() => {
    if (open) {
      setSelectedGroupId(null);
      setNewGroupName("");
      setNewGroupNameServerError(false);
    }
  }, [open]);

  const handleMove = async () => {
    if (!character || !campaignId || isMoving) return;
    if (!moveTarget) {
      if (createsGroup && !newGroupName.trim()) showToast(tCommon("errors.groupNameRequired"), "error");
      return;
    }

    setIsMoving(true);
    try {
      const result = await moveCharacterToNewOrExistingGroup({
        target: moveTarget,
        createGroup: (label) => GroupService.createGroup(campaignId, { label }),
        move: (targetGroupId) => moveCharacterToGroup(character._id, currentGroupId, targetGroupId),
      });

      if (result.status === "createFailed") {
        console.error("Error creating group for move:", result.error);
        if (isNameLabelValidationError(result.error)) {
          setNewGroupNameServerError(true);
        } else {
          showToast(tCommon("errors.groupCreationFailed"), "error");
        }
        return;
      }

      if (result.status === "moveFailed") {
        console.error("Error moving character:", result.error);
        showToast(t("moveCharacterFailed"), "error");
        // The new group was created: show it in the sidebar and let the GM pick it again.
        if (result.createdGroup) {
          await onMoved?.();
          setTargetGroups(await fetchMoveTargetGroups(campaignId).catch(() => []));
          setSelectedGroupId(result.targetGroupId);
        }
        return;
      }

      await onMovedToGroup?.(result.targetGroupId);
      await onMoved?.();
      onOpenChange(false);
    } finally {
      setIsMoving(false);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    const target = event.target;
    if (target instanceof HTMLTextAreaElement) return;
    // The open select list handles its own Enter.
    if (target instanceof HTMLElement && target.closest("[role='listbox']")) return;

    if (event.key === "Enter" && !isMoving && !isLoadingGroups && moveTarget) {
      event.preventDefault();
      void handleMove();
    }
  };

  const moveGroupSelectId = React.useId();
  const newGroupNameId = React.useId();

  const displayName =
    [character?.firstname, character?.lastname]
      .map((part) => (typeof part === "string" ? part.trim() : ""))
      .filter(Boolean)
      .join(" ") || t("unnamedCharacter");

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isMoving) onOpenChange(false);
      }}>
      <DialogContent
        className="sm:max-w-md rounded-[15px] bg-card"
        onKeyDown={handleKeyDown}>
        <DialogHeader>
          <DialogTitle>{t("moveCharacterDialogTitle")}</DialogTitle>
          <DialogDescription>{t("moveCharacterDialogDescription", { name: displayName })}</DialogDescription>
        </DialogHeader>

        {isLoadingGroups ? (
          <div
            className="flex items-center justify-center py-6"
            aria-busy="true"
            aria-label={t("moveCharacterSelectGroup")}>
            <Loader2
              className="h-5 w-5 animate-spin text-white/50"
              aria-hidden
            />
          </div>
        ) : (
          <div className="grid gap-4 py-2">
            {hasOtherGroups ? (
              <div className="grid gap-2">
                <Label htmlFor={moveGroupSelectId}>{t("moveCharacterSelectGroup")}</Label>
                <Select
                  value={selectedGroupId ?? undefined}
                  onValueChange={(value) => {
                    setSelectedGroupId(value);
                    setNewGroupNameServerError(false);
                  }}
                  disabled={isMoving}>
                  <SelectTrigger
                    id={moveGroupSelectId}
                    className="w-full">
                    <SelectValue placeholder={t("moveCharacterSelectGroupPlaceholder")} />
                  </SelectTrigger>
                  <SelectContent
                    position="popper"
                    className="w-(--radix-select-trigger-width)">
                    {availableGroups.map((group) => (
                      <SelectItem
                        key={group._id}
                        value={group._id}
                        textValue={group.label}>
                        <span className="flex min-w-0 items-center gap-2">
                          <span className="truncate">{group.label}</span>
                          {group.isArchived ? (
                            <span className="shrink-0 rounded-[8px] bg-white/10 px-1.5 py-0.5 text-xs text-white/60">
                              {t("moveCharacterArchivedGroupBadge")}
                            </span>
                          ) : null}
                        </span>
                      </SelectItem>
                    ))}
                    <SelectSeparator />
                    <SelectItem
                      value={MOVE_NEW_GROUP_VALUE}
                      textValue={t("moveCharacterCreateGroupOption")}>
                      <span className="flex items-center gap-2">
                        <Plus
                          className="size-4"
                          aria-hidden
                        />
                        {t("moveCharacterCreateGroupOption")}
                      </span>
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            ) : (
              <p className="text-sm text-white/60">{t("moveCharacterNoTargetGroups")}</p>
            )}

            {createsGroup ? (
              <NameLabelField
                id={newGroupNameId}
                label={t("moveCharacterNewGroupName")}
                placeholder={t("groupNamePlaceholder")}
                value={newGroupName}
                onChange={(value) => {
                  setNewGroupName(value);
                  setNewGroupNameServerError(false);
                }}
                disabled={isMoving}
                autoFocus
                serverError={newGroupNameServerError}
              />
            ) : null}
          </div>
        )}

        <DialogFooter>
          <Button
            type="button"
            variant="secondary"
            disabled={isMoving}
            onClick={() => onOpenChange(false)}>
            {tCommon("cancel")}
          </Button>
          <Button
            type="button"
            disabled={isMoving || isLoadingGroups || !moveTarget}
            onClick={() => void handleMove()}>
            {isMoving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {t("moveCharacterConfirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
