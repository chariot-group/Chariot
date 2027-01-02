"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { DisabledTrigger } from "@/components/ui/disabled-trigger";
import { Button } from "@/components/ui/button";
import { ButtonGroup, ButtonGroupSeparator } from "@/components/ui/button-group";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  selectBattleStarted,
  selectCurrentRound,
  selectInitiativeTrackerRows,
  selectIsSessionLaunched,
  selectSessionParticipants,
  updateInitiativeTrackerRow,
  type TrackerConcentration,
} from "@/store/slices/sessionSlice";
import { selectUser } from "@/store/slices/userSlice";
import CharacterService from "@/services/CharacterService";
import { useToast } from "@/hooks/useToast";
import type { NPC, Player, Spell, Spellcasting } from "@/types/character";
import { buildTrackerConcentration, isConcentrationSpell } from "@/components/initiativeTracker/concentration.utils";
import { ConcentrationStatesDialog } from "@/components/initiativeTracker/ConcentrationStatesDialog";
import { createTrackerId } from "@/components/initiativeTracker/trackerId";
import { submitTrackerConcentrationUpdate } from "@/lib/sessionConcentrationBridge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  getUpcastSlotLevels,
  hasAvailableSpellSlot,
  hasNpcInnateUsesRemaining,
  incrementNpcInnateSpellUses,
  incrementSpellSlotUsedInSpellcastingList,
  getRemainingSpellSlots,
  canCastSpellWithPreparedRules,
  classWithSpellPrepared,
} from "@/utils/magic.utils";
import { cn } from "@/lib/utils";
import { useActiveSessionCode } from "@/hooks/useActiveSessionCode";

type CharacterKind = "players" | "npcs";

interface SpellCastControlsProps {
  characterKind: CharacterKind;
  character: Player | NPC;
  spellcasting: Spellcasting;
  selectedSpell: Spell | null;
  accentColor: string;
  onCharacterUpdate?: (updated: Player | NPC) => void;
}

export default function SpellCastControls({
  characterKind,
  character,
  spellcasting,
  selectedSpell,
  accentColor,
  onCharacterUpdate,
}: SpellCastControlsProps) {
  const tMagic = useTranslations("characterDetail.magic");
  const toast = useToast();
  const dispatch = useAppDispatch();
  const isSessionLaunched = useAppSelector(selectIsSessionLaunched);
  const battleStarted = useAppSelector(selectBattleStarted);
  const currentRound = useAppSelector(selectCurrentRound);
  const trackerRows = useAppSelector(selectInitiativeTrackerRows);
  const participants = useAppSelector(selectSessionParticipants);
  const userId = useAppSelector(selectUser)?.keycloakId;
  const ownParticipant = participants.find((participant) => participant.userId === userId);
  const isGameMaster = ownParticipant?.status === "gameMaster";
  const canGiveStates = isGameMaster || ownParticipant?.characterId === character._id;
  const sessionCode = useActiveSessionCode();
  const [busy, setBusy] = useState(false);
  const [showLightCastFeedback, setShowLightCastFeedback] = useState(false);
  const [concentrationPromptOpen, setConcentrationPromptOpen] = useState(false);
  const [concentrationStatesRequest, setConcentrationStatesRequest] = useState<{
    rowId: string;
    concentration: TrackerConcentration;
  } | null>(null);
  const lightCastFeedbackTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showCast = isSessionLaunched && Boolean(onCharacterUpdate);

  const baseLevel = selectedSpell?.level ?? -1;
  const upcastLevels = selectedSpell ? getUpcastSlotLevels(spellcasting, baseLevel) : [];
  const cantripCastLabel = `${tMagic("castSpell")} ∞`;

  useEffect(() => {
    return () => {
      if (lightCastFeedbackTimeoutRef.current) {
        clearTimeout(lightCastFeedbackTimeoutRef.current);
      }
    };
  }, []);

  const offerConcentrationActivation = useCallback(() => {
    if (!selectedSpell || !isConcentrationSpell(selectedSpell) || !battleStarted || !sessionCode) {
      return;
    }
    setConcentrationPromptOpen(true);
  }, [battleStarted, selectedSpell, sessionCode]);

  const confirmConcentrationActivation = useCallback(() => {
    if (!selectedSpell || !sessionCode) return;

    const concentration = buildTrackerConcentration({
      id: createTrackerId("concentration"),
      spellName: selectedSpell.name,
      spellLevel: selectedSpell.level,
      className: spellcasting.className,
      sinceRound: currentRound,
    });

    const trackerRow = trackerRows.find((row) => row.characterId === character._id);
    if (trackerRow) {
      dispatch(
        updateInitiativeTrackerRow({
          id: trackerRow.id,
          changes: { concentration, pendingConcentrationCheck: null },
        }),
      );
      if (canGiveStates) setConcentrationStatesRequest({ rowId: trackerRow.id, concentration });
    }

    submitTrackerConcentrationUpdate(sessionCode, {
      characterId: character._id,
      concentration,
      pendingConcentrationCheck: null,
    });
    setConcentrationPromptOpen(false);
  }, [character._id, currentRound, dispatch, canGiveStates, selectedSpell, sessionCode, spellcasting.className, trackerRows]);

  const concentrationPromptDialog =
    concentrationPromptOpen && selectedSpell ? (
      <Dialog
        open={concentrationPromptOpen}
        onOpenChange={setConcentrationPromptOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{tMagic("concentrationPromptTitle")}</DialogTitle>
            <DialogDescription>
              {tMagic("concentrationPromptDescription", { name: selectedSpell.name })}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setConcentrationPromptOpen(false)}>
              {tMagic("concentrationPromptDecline")}
            </Button>
            <Button
              type="button"
              onClick={confirmConcentrationActivation}>
              {tMagic("concentrationPromptConfirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    ) : concentrationStatesRequest && sessionCode ? (
      <ConcentrationStatesDialog
        key={concentrationStatesRequest.concentration.id}
        casterRowId={concentrationStatesRequest.rowId}
        concentration={concentrationStatesRequest.concentration}
        playerSessionCode={isGameMaster ? undefined : sessionCode}
        onClose={() => setConcentrationStatesRequest(null)}
      />
    ) : null;

  const triggerLightCastFeedback = useCallback(() => {
    if (lightCastFeedbackTimeoutRef.current) {
      clearTimeout(lightCastFeedbackTimeoutRef.current);
    }
    setShowLightCastFeedback(true);
    lightCastFeedbackTimeoutRef.current = setTimeout(() => {
      setShowLightCastFeedback(false);
      lightCastFeedbackTimeoutRef.current = null;
    }, 1400);
  }, []);

  const castSlotsAtLevel = useCallback(
    async (slotLevel: number) => {
      if (!onCharacterUpdate || !selectedSpell || busy) return;
      if (!hasAvailableSpellSlot(spellcasting, slotLevel)) {
        toast.error(tMagic("spellCastNoSlots"));
        return;
      }

      setBusy(true);
      try {
        const list = character.spellcasting ?? [];
        const nextSpellcasting = incrementSpellSlotUsedInSpellcastingList(list, spellcasting.className, slotLevel);
        const updated = (await CharacterService.updateCharacter(
          characterKind,
          character._id,
          {
            spellcasting: nextSpellcasting,
          },
          sessionCode,
        )) as Player | NPC;
        onCharacterUpdate(updated);
        triggerLightCastFeedback();
        offerConcentrationActivation();
      } catch (e) {
        console.error(e);
        toast.error(tMagic("spellCastError"));
      } finally {
        setBusy(false);
      }
    },
    [
      busy,
      character._id,
      character.spellcasting,
      characterKind,
      onCharacterUpdate,
      selectedSpell,
      spellcasting,
      sessionCode,
      toast,
      tMagic,
      triggerLightCastFeedback,
      offerConcentrationActivation,
    ],
  );

  const castInnateLimited = useCallback(async () => {
    if (!onCharacterUpdate || !selectedSpell || busy) return;
    if (!hasNpcInnateUsesRemaining(selectedSpell)) {
      toast.error(tMagic("spellCastNoNpcUses"));
      return;
    }

    setBusy(true);
    try {
      const list = character.spellcasting ?? [];
      const nextSpellcasting = incrementNpcInnateSpellUses(list, spellcasting.className, selectedSpell);
      const updated = (await CharacterService.updateCharacter(
        characterKind,
        character._id,
        {
          spellcasting: nextSpellcasting,
        },
        sessionCode,
      )) as Player | NPC;
      onCharacterUpdate(updated);
      triggerLightCastFeedback();
      offerConcentrationActivation();
    } catch (e) {
      console.error(e);
      toast.error(tMagic("spellCastError"));
    } finally {
      setBusy(false);
    }
  }, [
    busy,
    character._id,
    character.spellcasting,
    characterKind,
    onCharacterUpdate,
    selectedSpell,
    spellcasting.className,
    sessionCode,
    toast,
    tMagic,
    triggerLightCastFeedback,
    offerConcentrationActivation,
  ]);

  if (!showCast || !selectedSpell || !onCharacterUpdate) {
    return null;
  }

  const lightCastFeedback = (
    <span
      className={cn("text-xs font-medium whitespace-nowrap transition-opacity", accentColor)}
      aria-live="polite">
      {showLightCastFeedback ? tMagic("spellCastLightFeedback") : ""}
    </span>
  );

  const isInnate = spellcasting.isInnate ?? false;

  const blockedBecauseNotPrepared =
    selectedSpell &&
    !isInnate &&
    classWithSpellPrepared(spellcasting) &&
    !canCastSpellWithPreparedRules(selectedSpell, spellcasting);

  /* ─── Sorts innés (PNJ / line avec isInnate) : utilisations / jour ─── */
  if (isInnate) {
    if (selectedSpell.usesPerDay == null) {
      return (
        <div
          className="flex items-center justify-end gap-2"
          role="group"
          aria-label={tMagic("spellCastRegion")}>
          {lightCastFeedback}
          <Button
            type="button"
            variant="secondary"
            size="sm"
            aria-label={tMagic("castSpellNpcInnateAria", { name: selectedSpell.name })}
            onClick={triggerLightCastFeedback}>
            {showLightCastFeedback ? (
              <Check
                className="size-4 shrink-0"
                aria-hidden
              />
            ) : null}
            {cantripCastLabel}
          </Button>
        </div>
      );
    }

    const noUsesLeft = !hasNpcInnateUsesRemaining(selectedSpell);
    const innateTooltip = tMagic("npcSpellUsesExhaustedTooltip");

    const innateButton = (
      <Button
        type="button"
        variant="secondary"
        size="sm"
        disabled={noUsesLeft || busy}
        aria-busy={busy}
        aria-label={tMagic("castSpellNpcInnateAria", { name: selectedSpell.name })}
        onClick={() => void castInnateLimited()}>
        {busy ? (
          <Loader2
            className="size-4 animate-spin shrink-0"
            aria-hidden
          />
        ) : null}
        {tMagic("castSpell")}
      </Button>
    );

    return (
      <>
        <div
          className="flex items-center justify-end gap-2"
          role="group"
          aria-label={tMagic("spellCastRegion")}>
          {lightCastFeedback}
          {noUsesLeft ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <DisabledTrigger label={tMagic("castSpell")}>{innateButton}</DisabledTrigger>
              </TooltipTrigger>
              <TooltipContent side="top">{innateTooltip}</TooltipContent>
            </Tooltip>
          ) : (
            innateButton
          )}
        </div>
        {concentrationPromptDialog}
      </>
    );
  }

  if (blockedBecauseNotPrepared) {
    const blockedBtn = (
      <Button
        type="button"
        variant="secondary"
        disabled
        size="sm"
        aria-label={tMagic("spellCastNotPreparedAria")}>
        {tMagic("castSpell")}
      </Button>
    );

    return (
      <div
        className="flex items-center justify-end gap-2"
        role="group"
        aria-label={tMagic("spellCastRegion")}>
        <Tooltip>
          <TooltipTrigger asChild>
            <DisabledTrigger label={tMagic("spellCastNotPreparedAria")}>{blockedBtn}</DisabledTrigger>
          </TooltipTrigger>
          <TooltipContent side="top">{tMagic("spellNotPreparedTooltip")}</TooltipContent>
        </Tooltip>
      </div>
    );
  }

  /* ─── Emplacements par niveau (PJ ou PNJ non inné) ─── */
  if (baseLevel <= 0) {
    return (
      <div
        className="flex items-center justify-end gap-2"
        role="group"
        aria-label={tMagic("spellCastRegion")}>
        {lightCastFeedback}
        <Button
          type="button"
          variant="secondary"
          size="sm"
          aria-label={tMagic("castSpellAtLevelAria", { level: 0, name: selectedSpell.name })}
          onClick={triggerLightCastFeedback}>
          {showLightCastFeedback ? (
            <Check
              className="size-4 shrink-0"
              aria-hidden
            />
          ) : null}
          {cantripCastLabel}
        </Button>
      </div>
    );
  }

  const noSlotForBase = !hasAvailableSpellSlot(spellcasting, baseLevel);
  const showUpcastTrigger = upcastLevels.length > 0;
  const allUpcastExhausted =
    upcastLevels.length > 0 && upcastLevels.every((l) => !hasAvailableSpellSlot(spellcasting, l));

  /* Joined to the upcast chevron: the inner corners are squared. */
  const mainRounded = showUpcastTrigger ? "rounded-r-none" : undefined;

  const slotTooltip = tMagic("spellSlotExhaustedTooltip");
  const baseSlotCount = getRemainingSpellSlots(spellcasting, baseLevel);

  const mainButton = (
    <Button
      type="button"
      variant="secondary"
      size="sm"
      disabled={noSlotForBase || busy}
      className={mainRounded}
      aria-busy={busy}
      aria-label={
        noSlotForBase
          ? tMagic("spellCastNoSlotsAria")
          : tMagic("castSpellAtLevelAria", { level: baseLevel, name: selectedSpell.name })
      }
      onClick={noSlotForBase ? undefined : () => void castSlotsAtLevel(baseLevel)}>
      {busy ? (
        <Loader2
          className="size-4 animate-spin shrink-0"
          aria-hidden
        />
      ) : null}
      {tMagic("castSpell")} (
      {tMagic("spellSlots", { current: baseSlotCount?.current || 0, total: baseSlotCount?.total || 0 })})
    </Button>
  );

  const chevronDisabled = busy || allUpcastExhausted;

  const chevronButton = (
    <Button
      type="button"
      variant="secondary"
      size="sm"
      className="rounded-l-none px-2.5"
      disabled={chevronDisabled}
      aria-label={tMagic("spellCastMoreOptionsAria")}>
      <ChevronDown
        className="size-4"
        aria-hidden
      />
    </Button>
  );

  return (
    <>
      <div
        className="flex items-center justify-end gap-2"
        role="group"
        aria-label={tMagic("spellCastRegion")}>
        {lightCastFeedback}
        <ButtonGroup>
          {noSlotForBase ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <DisabledTrigger label={tMagic("castSpell")}>{mainButton}</DisabledTrigger>
              </TooltipTrigger>
              <TooltipContent side="top">{slotTooltip}</TooltipContent>
            </Tooltip>
          ) : (
            mainButton
          )}
          {showUpcastTrigger && (
            <>
              <ButtonGroupSeparator />
              <DropdownMenu>
                {allUpcastExhausted && !busy ? (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <DisabledTrigger label={tMagic("spellCastMoreOptionsAria")}>
                        <DropdownMenuTrigger asChild>{chevronButton}</DropdownMenuTrigger>
                      </DisabledTrigger>
                    </TooltipTrigger>
                    <TooltipContent side="top">{slotTooltip}</TooltipContent>
                  </Tooltip>
                ) : (
                  <DropdownMenuTrigger asChild>{chevronButton}</DropdownMenuTrigger>
                )}
                <DropdownMenuContent
                  align="end"
                  className="min-w-48">
                  {upcastLevels.map((level) => {
                    const available = hasAvailableSpellSlot(spellcasting, level) && !busy;
                    const slotCount = getRemainingSpellSlots(spellcasting, level);
                    const label = `${tMagic("castAtLevelOption", { level })} (${tMagic("spellSlots", {
                      current: slotCount?.current || 0,
                      total: slotCount?.total || 0,
                    })})`;
                    if (!available) {
                      return (
                        <Tooltip key={level}>
                          <TooltipTrigger asChild>
                            <span className="block w-full">
                              <DropdownMenuItem
                                disabled
                                className="pointer-events-none"
                                onSelect={(e) => e.preventDefault()}
                                aria-label={label}>
                                {label}
                              </DropdownMenuItem>
                            </span>
                          </TooltipTrigger>
                          <TooltipContent side="left">{slotTooltip}</TooltipContent>
                        </Tooltip>
                      );
                    }
                    return (
                      <DropdownMenuItem
                        key={level}
                        onSelect={(e) => {
                          e.preventDefault();
                          void castSlotsAtLevel(level);
                        }}>
                        {label}
                      </DropdownMenuItem>
                    );
                  })}
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          )}
        </ButtonGroup>
      </div>
      {concentrationPromptDialog}
    </>
  );
}
