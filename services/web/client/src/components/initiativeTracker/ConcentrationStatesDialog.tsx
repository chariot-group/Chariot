"use client";

import * as React from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  applyConcentrationStates,
  isSameStateChoice,
  listLinkedConcentrationStates,
  listPlayerConcentrationStates,
  rememberPlayerConcentrationStates,
  resolveTargetChanges,
  type ConcentrationStateChoice,
} from "@/components/initiativeTracker/concentrationStates";
import { CONDITIONS } from "@/components/initiativeTracker/constants";
import { CUSTOM_EFFECT_NAME_MAX_LENGTH, customEffectNamesMatch } from "@/components/initiativeTracker/customEffects";
import {
  characterName,
  resolvePlayerTrackerDisplayName,
  sortInitiativeTrackerRows,
} from "@/components/initiativeTracker/utils";
import { useToast } from "@/hooks/useToast";
import { submitPlayerConcentrationStates } from "@/lib/sessionConcentrationBridge";
import { useAppSelector, useAppStore } from "@/store/hooks";
import {
  selectCustomEffectCatalog,
  selectInitiativeTrackerRows,
  type InitiativeTrackerRow,
  type TrackerConcentration,
} from "@/store/slices/sessionSlice";

const NEW_EFFECT = "new";
const CUSTOM_PREFIX = "custom:";

type ConcentrationStatesDialogProps = {
  casterRowId: string;
  concentration: TrackerConcentration;
  /** Set for a player: the answer is sent to the GM client, the only one that applies states. */
  playerSessionCode?: string;
  onClose: () => void;
};

/**
 * FR-tracker-concentration (Linked States) — asked to the caster once a concentration spell is set: which state does
 * it give, and to whom? Skipping it keeps the concentration without any state.
 */
export function ConcentrationStatesDialog({
  casterRowId,
  concentration,
  playerSessionCode,
  onClose,
}: ConcentrationStatesDialogProps) {
  const t = useTranslations("initTracker.tracker");
  const toast = useToast();
  const store = useAppStore();
  const rows = useAppSelector(selectInitiativeTrackerRows);
  const storedCatalog = useAppSelector(selectCustomEffectCatalog);
  const linkedStates = React.useMemo(
    () => (playerSessionCode ? listPlayerConcentrationStates : listLinkedConcentrationStates)(rows, concentration.id),
    [concentration.id, playerSessionCode, rows],
  );
  // The GM's catalog is not disclosed: a player only finds the effects already given by this spell.
  const effectNames = (
    playerSessionCode
      ? linkedStates.flatMap(({ state }) => (state.kind === "customEffect" ? [state.name] : []))
      : storedCatalog.map((entry) => entry.name)
  ).filter((name, index, names) => names.findIndex((other) => customEffectNamesMatch(other, name)) === index);
  const sortedRows = React.useMemo(() => sortInitiativeTrackerRows(rows), [rows]);
  const caster = rows.find((row) => row.id === casterRowId);
  const [stateValue, setStateValue] = React.useState("");
  // Most spells without a standard condition (Bless, Hex…) are tracked under their own name.
  const [effectName, setEffectName] = React.useState(() =>
    concentration.spellName.slice(0, CUSTOM_EFFECT_NAME_MAX_LENGTH),
  );
  const [sending, setSending] = React.useState(false);
  /** Boxes changed by hand; the others show who already has the chosen state from this spell. */
  const [checkedByHand, setCheckedByHand] = React.useState<Record<string, boolean>>({});
  const fieldId = React.useId();

  // A player may not see concentrations, their own included: the GM client checks it is still current.
  if (!caster || (!playerSessionCode && caster.concentration?.id !== concentration.id)) return null;

  const rowName = (row: InitiativeTrackerRow) => {
    const realName = characterName(row.firstname, row.lastname, row.surname);
    if (!playerSessionCode || (row.id === casterRowId && realName)) return realName;
    return resolvePlayerTrackerDisplayName(row) ?? t("hiddenField");
  };

  const isNewEffect = stateValue === NEW_EFFECT;
  const choice: ConcentrationStateChoice = isNewEffect
    ? { kind: "customEffect", name: effectName.trim() }
    : stateValue.startsWith(CUSTOM_PREFIX)
      ? { kind: "customEffect", name: stateValue.slice(CUSTOM_PREFIX.length) }
      : { kind: "condition", condition: stateValue };
  const currentRowIds = new Set(
    linkedStates.filter(({ state }) => isSameStateChoice(state, choice)).map(({ rowId }) => rowId),
  );
  const { checkedRowIds, targetRowIds, removedRowIds, hasChanges } = resolveTargetChanges(
    sortedRows.map((row) => row.id),
    currentRowIds,
    checkedByHand,
  );
  const isUpdate = currentRowIds.size > 0;
  const canConfirm = !sending && stateValue !== "" && (!isNewEffect || effectName.trim().length > 0) && hasChanges;
  // Losing its last linked state ends the concentration: say it before saving.
  const endsConcentration =
    isUpdate && checkedRowIds.length === 0 && linkedStates.every(({ state }) => isSameStateChoice(state, choice));

  const confirm = async () => {
    if (!canConfirm) return;
    const request = { concentrationId: concentration.id, targetRowIds, removedRowIds, state: choice };
    if (!playerSessionCode) {
      applyConcentrationStates(store, casterRowId, request);
    } else {
      setSending(true);
      const sent = await submitPlayerConcentrationStates(playerSessionCode, {
        characterId: caster.characterId,
        ...request,
      });
      setSending(false);
      if (!sent) {
        toast.error(t("stateLink.sendFailed"));
        return;
      }
      rememberPlayerConcentrationStates(request);
    }
    onClose();
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("stateLink.askTitle", { spell: concentration.spellName })}</DialogTitle>
          <DialogDescription>
            {t("stateLink.askDescription", { source: rowName(caster) })}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor={`${fieldId}-state`}>{t("condition")}</Label>
            <Select
              value={stateValue}
              onValueChange={setStateValue}>
              <SelectTrigger
                id={`${fieldId}-state`}
                className="w-full">
                <SelectValue placeholder={t("stateLink.chooseState")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NEW_EFFECT}>{t("customEffectCreate")}</SelectItem>
                {effectNames.length > 0 ? (
                  <SelectGroup>
                    <SelectLabel>{t("customEffectSection")}</SelectLabel>
                    {effectNames.map((name) => (
                      <SelectItem
                        key={name}
                        value={`${CUSTOM_PREFIX}${name}`}>
                        {name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                ) : null}
                <SelectGroup>
                  <SelectLabel>{t("condition")}</SelectLabel>
                  {CONDITIONS.map((condition) => (
                    <SelectItem
                      key={condition}
                      value={condition}>
                      {t(`conditions.${condition}`)}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </div>

          {isNewEffect ? (
            <div className="flex flex-col gap-2">
              <Label htmlFor={`${fieldId}-name`}>{t("customEffectName")}</Label>
              <Input
                id={`${fieldId}-name`}
                value={effectName}
                maxLength={CUSTOM_EFFECT_NAME_MAX_LENGTH}
                onChange={(event) => setEffectName(event.target.value)}
              />
            </div>
          ) : null}

          <div
            role="group"
            aria-labelledby={`${fieldId}-targets`}
            className="flex flex-col gap-2">
            <span
              id={`${fieldId}-targets`}
              className="text-sm font-medium">
              {t("stateLink.targets")}
            </span>
            <div className="flex max-h-48 flex-col gap-2 overflow-y-auto p-0.5">
              {sortedRows.map((row) => (
                <label
                  key={row.id}
                  className="flex cursor-pointer items-center gap-2 text-sm">
                  <Checkbox
                    checked={checkedRowIds.includes(row.id)}
                    onCheckedChange={(checked) =>
                      setCheckedByHand((current) => ({ ...current, [row.id]: checked === true }))
                    }
                  />
                  <span className="min-w-0 truncate">{rowName(row)}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <p
          role="status"
          className="text-sm text-white/70 empty:sr-only">
          {endsConcentration ? t("stateLink.endsConcentration", { source: rowName(caster) }) : null}
        </p>

        <DialogFooter>
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}>
            {t(isUpdate ? "concentration.cancel" : "stateLink.skip")}
          </Button>
          <Button
            type="button"
            disabled={!canConfirm}
            aria-busy={sending}
            onClick={() => void confirm()}>
            {t(isUpdate ? "stateLink.update" : "conditionAddConfirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
