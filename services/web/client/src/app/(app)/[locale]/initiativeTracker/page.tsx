"use client";

import * as React from "react";
import { useRouter } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { LayersMinus, LayersPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { AddCombatantsDialog, useHasAddableCombatants } from "@/components/dialogs/AddCombatantsDialog";
import { RemoveCombatantGroupsDialog } from "@/components/dialogs/RemoveCombatantGroupsDialog";
import { InitiativeTrackerHealthDialog } from "@/components/initiativeTracker/InitiativeTrackerHealthDialog";
import { InitiativeTrackerTable } from "@/components/initiativeTracker/InitiativeTrackerTable";
import type {
  ConditionSelectStateLinkProps,
  ConditionSelectCustomEffectsProps,
} from "@/components/initiativeTracker/ConditionSelect";
import { ConcentrationStatesDialog } from "@/components/initiativeTracker/ConcentrationStatesDialog";
import type { StateLink } from "@/components/initiativeTracker/stateLinks";
import {
  InitiativeTrackerRoundFooter,
  InitiativeTrackerTurnControls,
  type PreviousTurnState,
} from "@/components/initiativeTracker/InitiativeTrackerTurnControls";
import type { ActiveInitiativeTrackerCondition } from "@/components/initiativeTracker/types";
import {
  characterName,
  canUndoBattleTurn,
  isBattleTurnLocked,
  buildBattleTurnKey,
  sortInitiativeTrackerRows,
  trackerMirrorFieldsFromCharacter,
  filterRowsForPlayerView,
  isSessionParticipantTrackerRow,
  canRemoveTrackerGroup,
  countMissingInitiatives,
  type InitiativeTrackerRowStatus,
} from "@/components/initiativeTracker/utils";
import CharacterService from "@/services/CharacterService";
import { buildSessionCharacterHref, withSessionCodeQuery } from "@/lib/sessionInAppNavigation";
import { flushPendingInitiativeInputs } from "@/lib/flushPendingInitiativeInputs";
import {
  buildConditionEntry,
  formatRemainingConditionDuration,
} from "@/components/initiativeTracker/conditionDuration";
import {
  buildCustomEffectEntry,
  upsertCustomEffectDefinition,
} from "@/components/initiativeTracker/customEffects";
import {
  ROUND_DURATION_SECONDS,
  SESSION_PARTICIPANTS_GROUP_ID,
  TRACKER_FIT_SCREEN_CLASS,
} from "@/components/initiativeTracker/constants";
import type {
  InitiativeTrackerConditionDurationUnit,
  InitiativeTrackerConditionEntry,
} from "@/store/slices/sessionSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useAppStore } from "@/store/hooks";
import { useUser } from "@/hooks/useUser";
import { submitTrackerConcentrationUpdate } from "@/lib/sessionConcentrationBridge";
import { emitBattleStateUpdate } from "@/lib/sessionBattleSyncBridge";
import { getPooledSessionSocket } from "@/lib/sessionSocketPool";
import { ConcentrationSaveDialog } from "@/components/initiativeTracker/ConcentrationSaveDialog";
import {
  buildPendingConcentrationCheckSignature,
  clearConcentrationSaveAutoShownKeys,
  markConcentrationSaveAutoShown,
  shouldAutoOpenConcentrationSaveDialog,
  shouldShowConcentrationSaveDialog,
} from "@/components/initiativeTracker/concentration.utils";
import {
  endBattle,
  nextBattleTurn,
  previousBattleTurn,
  selectActiveTurnRowId,
  selectBattleInitialized,
  selectBattleStarted,
  selectCharacterSheetRemoteVersions,
  selectCurrentRound,
  selectCurrentUserParticipant,
  selectLastConsultedSheetPath,
  selectBattleStateSnapshot,
  selectSessionInitBattleDraft,
  selectTurnsWithActions,
  selectInitiativeTrackerRows,
  selectIsSessionLaunched,
  selectSessionCode,
  selectSessionParticipants,
  selectCustomEffectCatalog,
  removeInitiativeTrackerRow,
  removeInitiativeTrackerRows,
  startBattle,
  applyTrackerState,
  setTrackerStateLink,
  updateInitiativeTrackerRow,
  updateInitiativeTrackerRowsBulk,
  setCustomEffectCatalog,
} from "@/store/slices/sessionSlice";
import type { InitiativeTrackerRow, TrackerConcentration } from "@/store/slices/sessionSlice";

export default function InitiativeTrackerPage() {
  const t = useTranslations("initTracker.tracker");
  const tInit = useTranslations("initTracker");
  const hasAddableCombatants = useHasAddableCombatants();
  const tBattle = useTranslations("characterDetail.battle");
  const dispatch = useAppDispatch();
  const store = useAppStore();
  const router = useRouter();
  const sessionCode = useAppSelector(selectSessionCode);
  const isSessionLaunched = useAppSelector(selectIsSessionLaunched);
  const participants = useAppSelector(selectSessionParticipants);
  const user = useUser();
  const [healthDialogRow, setHealthDialogRow] = React.useState<InitiativeTrackerRow | null>(null);
  const rows = useAppSelector(selectInitiativeTrackerRows);
  const battleInitialized = useAppSelector(selectBattleInitialized);
  const battleStarted = useAppSelector(selectBattleStarted);
  const activeTurnRowId = useAppSelector(selectActiveTurnRowId);
  const currentRound = useAppSelector(selectCurrentRound);
  const turnsWithActions = useAppSelector(selectTurnsWithActions);
  const remoteCharacterVersions = useAppSelector(selectCharacterSheetRemoteVersions);
  const lastConsultedSheetPath = useAppSelector(selectLastConsultedSheetPath);
  const initBattleDraft = useAppSelector(selectSessionInitBattleDraft);
  const customEffectCatalog = useAppSelector(selectCustomEffectCatalog);

  const isGameMaster = React.useMemo(() => {
    const userId = user.user?.keycloakId;
    if (!userId) return true;
    return participants.some((p) => p.userId === userId && p.status === "gameMaster");
  }, [participants, user.user?.keycloakId]);

  const trackerMode = isGameMaster ? "gm" : "player";
  const allowPlayerInitiativeInput = initBattleDraft.allowPlayerInitiativeInput ?? false;
  const previousBattleInitializedRef = React.useRef(battleInitialized);

  const ownCharacterId = React.useMemo(() => {
    const userId = user.user?.keycloakId;
    if (!userId) return null;
    return participants.find((p) => p.userId === userId)?.characterId ?? null;
  }, [participants, user.user?.keycloakId]);
  const ownParticipant = useAppSelector((state) =>
    user.user?.keycloakId ? selectCurrentUserParticipant(state, user.user.keycloakId) : null,
  );

  const ownCharacterSheetHref = React.useMemo(() => {
    if (!ownCharacterId) return null;
    return buildSessionCharacterHref(ownCharacterId, sessionCode);
  }, [ownCharacterId, sessionCode]);

  const playerCanAccessPreparationTracker = !isGameMaster
    && battleInitialized
    && !battleStarted
    && allowPlayerInitiativeInput
    && ownCharacterId != null
    && ownParticipant?.status === "connected";
  const playerCanEditOwnInitiative = playerCanAccessPreparationTracker;
  const playerCanEditOwnConcentration = !isGameMaster
    && battleStarted
    && ownCharacterId != null
    && ownParticipant?.status === "connected";

  const [concentrationStatesRequest, setConcentrationStatesRequest] = React.useState<{
    rowId: string;
    concentration: TrackerConcentration;
  } | null>(null);
  const [concentrationSaveDialogRow, setConcentrationSaveDialogRow] = React.useState<InitiativeTrackerRow | null>(null);

  const visibleRows = React.useMemo(() => {
    if (isGameMaster) {
      return sortInitiativeTrackerRows(rows);
    }

    if (!battleStarted) {
      return ownCharacterId ? rows.filter((row) => row.characterId === ownCharacterId) : [];
    }

    return filterRowsForPlayerView(rows);
  }, [battleStarted, isGameMaster, ownCharacterId, rows]);

  const canRemoveGroup = React.useMemo(() => canRemoveTrackerGroup(rows), [rows]);
  const missingInitiativeCount = React.useMemo(
    () => (isGameMaster && !battleStarted ? countMissingInitiatives(rows) : 0),
    [battleStarted, isGameMaster, rows],
  );

  const activeTurnIndex = React.useMemo(() => {
    if (!activeTurnRowId) return -1;
    return visibleRows.findIndex((row) => row.id === activeTurnRowId);
  }, [activeTurnRowId, visibleRows]);

  const hasPreviousTurn = activeTurnIndex > 0 || currentRound > 1;

  const previousTurnState = React.useMemo((): PreviousTurnState => {
    if (!battleStarted || !hasPreviousTurn || !activeTurnRowId) return "noPreviousTurn";

    const currentKey = buildBattleTurnKey(currentRound, activeTurnRowId);
    if (isBattleTurnLocked(currentKey, turnsWithActions)) return "currentTurnLocked";

    return canUndoBattleTurn(visibleRows, currentRound, activeTurnRowId, turnsWithActions)
      ? "available"
      : "noPreviousTurn";
  }, [activeTurnRowId, battleStarted, currentRound, hasPreviousTurn, visibleRows, turnsWithActions]);

  const canGoPrevious = previousTurnState === "available";

  const broadcastCurrentBattleState = React.useCallback((options?: { includeEnded?: boolean }) => {
    if (!isGameMaster || !isSessionLaunched) return;
    const snapshot = selectBattleStateSnapshot(
      store.getState() as Parameters<typeof selectBattleStateSnapshot>[0],
    );
    if (
      !snapshot.battleStarted
      && !(snapshot.battleInitialized && snapshot.allowPlayerInitiativeInput)
      && !options?.includeEnded
    ) {
      return;
    }
    emitBattleStateUpdate(snapshot);
  }, [isGameMaster, isSessionLaunched, store]);

  const dispatchTrackerAction = React.useCallback((
    action: ReturnType<
      | typeof updateInitiativeTrackerRow
      | typeof removeInitiativeTrackerRow
      | typeof removeInitiativeTrackerRows
      | typeof updateInitiativeTrackerRowsBulk
      | typeof applyTrackerState
      | typeof setTrackerStateLink
      | typeof startBattle
      | typeof endBattle
      | typeof nextBattleTurn
      | typeof previousBattleTurn
    >,
    options?: { includeEnded?: boolean },
  ) => {
    dispatch(action);
    broadcastCurrentBattleState(options);
  }, [broadcastCurrentBattleState, dispatch]);

  const updateRow = (id: string, changes: Partial<Omit<InitiativeTrackerRow, "id">>) => {
    dispatchTrackerAction(updateInitiativeTrackerRow({ id, changes }));
  };

  const lastSyncedVersionsRef = React.useRef<Map<string, number>>(new Map());

  React.useEffect(() => {
    if (!isGameMaster) return;

    const rowIdsByCharacterId = new Map<string, string[]>();
    for (const row of rows) {
      const list = rowIdsByCharacterId.get(row.characterId) ?? [];
      list.push(row.id);
      rowIdsByCharacterId.set(row.characterId, list);
    }

    if (rowIdsByCharacterId.size === 0) {
      return;
    }

    let cancelled = false;
    const refreshes: Promise<void>[] = [];

    rowIdsByCharacterId.forEach((rowIds, characterId) => {
      const remoteVersion = remoteCharacterVersions[characterId] ?? 0;
      const lastSeen = lastSyncedVersionsRef.current.get(characterId) ?? 0;
      if (remoteVersion <= lastSeen) return;
      lastSyncedVersionsRef.current.set(characterId, remoteVersion);

      refreshes.push(
        CharacterService.getCharacterById(characterId, { sessionCode })
          .then((character) => {
            if (cancelled) return;
            const fields = trackerMirrorFieldsFromCharacter(character);
            rowIds.forEach((rowId) => {
              dispatchTrackerAction(updateInitiativeTrackerRow({ id: rowId, changes: fields }));
            });
          })
          .catch(() => {
            lastSyncedVersionsRef.current.set(characterId, lastSeen);
          }),
      );
    });

    void Promise.allSettled(refreshes);

    return () => {
      cancelled = true;
    };
  }, [dispatchTrackerAction, isGameMaster, remoteCharacterVersions, rows, sessionCode]);

  const getSheetHref = (characterId: string) => buildSessionCharacterHref(characterId, sessionCode);

  const addCondition = (
    row: InitiativeTrackerRow,
    condition: ActiveInitiativeTrackerCondition,
    duration?: Parameters<typeof buildConditionEntry>[1],
    link?: StateLink,
  ) => {
    dispatchTrackerAction(
      applyTrackerState({ rowIds: [row.id], condition: buildConditionEntry(condition, duration, link) }),
    );
  };

  const removeCondition = (row: InitiativeTrackerRow, condition: ActiveInitiativeTrackerCondition) => {
    const nextConditions = (row.conditions ?? []).filter((entry) => entry.condition !== condition);
    updateRow(row.id, { conditions: nextConditions });
  };

  const clearConditions = (row: InitiativeTrackerRow) => {
    updateRow(row.id, { conditions: [], customEffects: [] });
  };

  const addCustomEffect: ConditionSelectCustomEffectsProps["onAdd"] = (row, input, duration, link) => {
    const catalog = selectCustomEffectCatalog(store.getState() as Parameters<typeof selectCustomEffectCatalog>[0]);
    const result = upsertCustomEffectDefinition(catalog, input);
    if (!result.ok) return;
    dispatch(setCustomEffectCatalog(result.catalog));
    dispatchTrackerAction(
      applyTrackerState({ rowIds: [row.id], customEffect: buildCustomEffectEntry(result.definition, duration, link) }),
    );
  };

  const setStateLink: ConditionSelectStateLinkProps["onSetLink"] = (row, state, link) => {
    dispatchTrackerAction(setTrackerStateLink({ rowId: row.id, state, link }));
  };

  const removeCustomEffect: ConditionSelectCustomEffectsProps["onRemove"] = (row, effectId) => {
    updateRow(row.id, {
      customEffects: (row.customEffects ?? []).filter((entry) => entry.effectId !== effectId),
    });
  };

  React.useEffect(() => {
    if (!isGameMaster && !battleStarted && !playerCanAccessPreparationTracker) {
      if (ownCharacterSheetHref) {
        router.replace(ownCharacterSheetHref);
      }
      return;
    }

    const hadBattle = previousBattleInitializedRef.current;
    previousBattleInitializedRef.current = battleInitialized;

    if (battleInitialized || !hadBattle) {
      return;
    }

    if (isGameMaster) {
      if (lastConsultedSheetPath) {
        router.replace(withSessionCodeQuery(lastConsultedSheetPath, sessionCode));
      }
      return;
    }

    if (ownCharacterSheetHref) {
      router.replace(ownCharacterSheetHref);
    }
  }, [
    battleInitialized,
    battleStarted,
    isGameMaster,
    lastConsultedSheetPath,
    ownCharacterSheetHref,
    playerCanAccessPreparationTracker,
    router,
    sessionCode,
  ]);

  React.useEffect(() => {
    if (!isGameMaster || battleStarted || !battleInitialized || !allowPlayerInitiativeInput) return;

    const socket = getPooledSessionSocket();
    if (!socket) return;

    const onPlayerInitiativeSubmitted = ({
      characterId,
      initiative,
      userId,
    }: {
      characterId?: string;
      initiative?: number;
      userId?: string;
    }) => {
      if (typeof characterId !== "string" || !characterId.trim()) return;
      if (!Number.isFinite(initiative)) return;
      if (typeof userId !== "string" || !userId.trim()) return;

      const participant = participants.find((p) => p.userId === userId);
      if (!participant || participant.status === "gameMaster" || participant.characterId !== characterId) {
        return;
      }

      const row = rows.find((candidate) => candidate.characterId === characterId);
      if (!row || row.groupId !== SESSION_PARTICIPANTS_GROUP_ID) return;

      dispatchTrackerAction(
        updateInitiativeTrackerRow({
          id: row.id,
          changes: { initiative: Math.trunc(Number(initiative)) },
        }),
      );
    };

    socket.on("session:player-initiative-submitted", onPlayerInitiativeSubmitted);

    return () => {
      socket.off("session:player-initiative-submitted", onPlayerInitiativeSubmitted);
    };
  }, [
    allowPlayerInitiativeInput,
    battleInitialized,
    battleStarted,
    dispatchTrackerAction,
    isGameMaster,
    participants,
    rows,
  ]);

  const playerUpdateRow = React.useCallback((id: string, changes: Partial<Omit<InitiativeTrackerRow, "id">>) => {
    if (!playerCanEditOwnInitiative || !ownCharacterId) return;

    const row = rows.find((candidate) => candidate.id === id);
    if (!row || row.characterId !== ownCharacterId) return;

    const nextInitiative = changes.initiative;
    if (!Number.isFinite(nextInitiative)) return;
    const normalizedInitiative = Math.trunc(Number(nextInitiative));

    dispatch(updateInitiativeTrackerRow({
      id,
      changes: { initiative: normalizedInitiative },
    }));

    const socket = getPooledSessionSocket();
    const userId = user.user?.keycloakId;
    if (!socket || !sessionCode || !userId) return;

    socket.emit("session:player-initiative-submitted", {
      sessionId: sessionCode,
      characterId: ownCharacterId,
      initiative: normalizedInitiative,
    });
  }, [dispatch, ownCharacterId, playerCanEditOwnInitiative, rows, sessionCode, user.user?.keycloakId]);

  const applyConcentrationUpdate = React.useCallback((
    row: InitiativeTrackerRow,
    changes: {
      concentration?: TrackerConcentration | null;
      pendingConcentrationCheck?: InitiativeTrackerRow["pendingConcentrationCheck"];
    },
    options?: { skipBroadcast?: boolean },
  ) => {
    if (isGameMaster) {
      dispatchTrackerAction(updateInitiativeTrackerRow({ id: row.id, changes }));
      return;
    }

    if (!playerCanEditOwnConcentration || row.characterId !== ownCharacterId || !sessionCode) return;

    dispatch(updateInitiativeTrackerRow({ id: row.id, changes }));

    if (options?.skipBroadcast) return;

    submitTrackerConcentrationUpdate(sessionCode, {
      characterId: row.characterId,
      concentration: changes.concentration !== undefined ? changes.concentration : row.concentration ?? null,
      pendingConcentrationCheck:
        changes.pendingConcentrationCheck !== undefined
          ? changes.pendingConcentrationCheck
          : row.pendingConcentrationCheck ?? null,
    });
  }, [dispatch, dispatchTrackerAction, isGameMaster, ownCharacterId, playerCanEditOwnConcentration, sessionCode]);

  const handleSetConcentration = React.useCallback((
    row: InitiativeTrackerRow,
    concentration: TrackerConcentration | null,
  ) => {
    if (!battleStarted) return;
    if (!isGameMaster && (!playerCanEditOwnConcentration || row.characterId !== ownCharacterId)) return;
    applyConcentrationUpdate(row, { concentration, pendingConcentrationCheck: null });
    // New spell (not a rename): ask who it affects.
    if (concentration && concentration.id !== row.concentration?.id) {
      setConcentrationStatesRequest({ rowId: row.id, concentration });
    }
  }, [applyConcentrationUpdate, battleStarted, isGameMaster, ownCharacterId, playerCanEditOwnConcentration]);

  const handleResolvePendingConcentrationCheck = React.useCallback((
    row: InitiativeTrackerRow,
    result: "kept" | "lost" | "later",
  ) => {
    if (result === "later") {
      setConcentrationSaveDialogRow(null);
      return;
    }
    if (result === "lost") {
      applyConcentrationUpdate(row, { concentration: null, pendingConcentrationCheck: null });
      setConcentrationSaveDialogRow(null);
      return;
    }
    applyConcentrationUpdate(row, { pendingConcentrationCheck: null });
    setConcentrationSaveDialogRow(null);
  }, [applyConcentrationUpdate]);

  const openConcentrationSaveDialogForRow = React.useCallback((row: InitiativeTrackerRow) => {
    if (!shouldShowConcentrationSaveDialog({ row, isGameMaster, ownCharacterId })) return;
    if (!row.concentration || !row.pendingConcentrationCheck) return;

    const signature = buildPendingConcentrationCheckSignature(row.pendingConcentrationCheck);
    markConcentrationSaveAutoShown(row.id, signature);
    setConcentrationSaveDialogRow(row);
  }, [isGameMaster, ownCharacterId]);

  React.useEffect(() => {
    if (!battleStarted) {
      clearConcentrationSaveAutoShownKeys();
      setConcentrationSaveDialogRow(null);
      return;
    }

    for (const row of rows) {
      const pending = row.pendingConcentrationCheck;
      if (!pending || !row.concentration) continue;
      if (!shouldShowConcentrationSaveDialog({ row, isGameMaster, ownCharacterId })) continue;

      const signature = buildPendingConcentrationCheckSignature(pending);
      if (!shouldAutoOpenConcentrationSaveDialog(row.id, signature)) continue;

      openConcentrationSaveDialogForRow(row);
      break;
    }
  }, [battleStarted, isGameMaster, ownCharacterId, openConcentrationSaveDialogForRow, rows]);

  if (!isGameMaster && !battleStarted && !playerCanAccessPreparationTracker) {
    return null;
  }

  const getRowLabels = (row: InitiativeTrackerRow) => {
    const name = characterName(row.firstname, row.lastname, row.surname);

    return {
      initiativeFor: t("initiativeFor", { name }),
      initiativeModifierFor: (bonus: string) => t("initiativeModifierFor", { bonus }),
      initiativeRollPlaceholder: t("initiativeRollPlaceholder"),
      shortStatLabels: {
        initiative: t("initiativeShort"),
        hitPoints: t("hitPoints"),
        armorClass: t("armorClass"),
      },
      initiativeTotalPreview: t("initiativeTotalPreview"),
      viewSheetFor: t("viewSheetFor", { name }),
      viewSheet: t("viewSheet"),
      viewOwnSheet: t("viewOwnSheet"),
      onlyOwnCharacterSheet: t("onlyOwnCharacterSheet"),
      conditionFor: t("conditionFor", { name }),
      conditionSearchPlaceholder: t("conditionSearchPlaceholder"),
      conditionSearchClear: t("conditionSearchClear"),
      conditionClearAll: t("conditionClearAll"),
      conditionSearchEmpty: t("conditionSearchEmpty"),
      conditionAddBack: t("conditionAddBack"),
      conditionAddConfirm: t("conditionAddConfirm"),
      conditionDurationEnable: t("conditionDurationEnable"),
      conditionDurationAmount: t("conditionDurationAmount"),
      conditionRoundHint: t("conditionRoundHint", { seconds: ROUND_DURATION_SECONDS }),
      visibleFor: t("visibleFor", { name }),
      playerDisplayNameSubtitle: t("playerDisplayNameSubtitle"),
      ownCharacterBadge: t("ownCharacterBadge"),
      ownCharacterLabel: t("ownCharacterLabel", { name }),
      hiddenField: t("hiddenField"),
      otherGroup: t("otherGroup"),
      expandDetails: t("expandDetails", { name }),
      collapseDetails: t("collapseDetails", { name }),
      detailsFor: t("detailsFor", { name }),
      activeTurn: t("activeTurn"),
      visibilityDialog: {
        title: t("visibilityDialog.title"),
        showToPlayers: t("visibilityDialog.showToPlayers"),
        playerDisplayName: t("visibilityDialog.playerDisplayName"),
        playerDisplayNameHint: t("visibilityDialog.playerDisplayNameHint"),
        playerDisplayNamePlaceholder: t("visibilityDialog.playerDisplayNamePlaceholder"),
        configureFor: t("visibilityDialog.configureFor", { name }),
        apply: t("visibilityDialog.apply"),
        cancel: t("visibilityDialog.cancel"),
        leaveInitiative: t("visibilityDialog.leaveInitiative"),
        playerRowVisibilityHint: t("visibilityDialog.playerRowVisibilityHint"),
        fields: {
          initiative: t("visibilityDialog.fields.initiative"),
          name: t("visibilityDialog.fields.name"),
          hitPoints: t("visibilityDialog.fields.hitPoints"),
          lifeStatus: t("visibilityDialog.fields.lifeStatus"),
          armorClass: t("visibilityDialog.fields.armorClass"),
          conditions: t("visibilityDialog.fields.conditions"),
          concentration: t("visibilityDialog.fields.concentration"),
          groupLabel: t("visibilityDialog.fields.groupLabel"),
        },
      },
      selectRowFor: t("selectRowFor", { name }),
      selectRowForVisibility: t("selectRowForVisibility", { name }),
      hitPointsFor: t("hitPointsFor", { name }),
      hitPointsSessionTooltip: tBattle("healthPointsSessionTooltip"),
      hpAbbr: tBattle("hpAbbr"),
      getConditionLabel: (condition: ActiveInitiativeTrackerCondition | "none") => t(`conditions.${condition}`),
      getConditionDescription: (condition: ActiveInitiativeTrackerCondition) =>
        t(`conditionDescriptions.${condition}`),
      formatConditionEntryDuration: (entry: Pick<InitiativeTrackerConditionEntry, "duration" | "remainingSeconds">) => {
        if (entry.duration?.unit === "untilCombatEnd") {
          return t("conditionDurationUntilCombatEnd");
        }

        if (entry.remainingSeconds != null) {
          return formatRemainingConditionDuration(entry.remainingSeconds, (unit, amount) =>
            t(`conditionDurationUnits.${unit}`, { amount }),
          );
        }

        return null;
      },
      getConditionDurationUnits: (): { value: InitiativeTrackerConditionDurationUnit; label: string }[] => [
        { value: "seconds", label: t("conditionDurationUnitLabels.seconds") },
        { value: "minutes", label: t("conditionDurationUnitLabels.minutes") },
        { value: "hours", label: t("conditionDurationUnitLabels.hours") },
        { value: "rounds", label: t("conditionDurationUnitLabels.rounds") },
        { value: "untilCombatEnd", label: t("conditionDurationUnitLabels.untilCombatEnd") },
      ],
      getStatusLabel: (status: InitiativeTrackerRowStatus) => t(`statusLabels.${status}`, { name }),
    };
  };

  if (visibleRows.length === 0) {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <div className="rounded-[30px] bg-card/90 px-6 py-5 text-center shadow-xl">
          <h1 className="text-xl font-bold text-white">{t("emptyTitle")}</h1>
          <p className="mt-2 text-sm text-white/70">
            {isGameMaster ? t("emptyDescription") : t("playerEmptyDescription")}
          </p>
        </div>
      </main>
    );
  }

  return (
    // Flex column: the tracker card fits its height and scrolls its rows; the page only scrolls on very
    // short screens (FR-combat-initiative-tracker).
    <main className="flex flex-1 flex-col overflow-y-auto overflow-x-hidden px-2 py-3 sm:px-5 lg:px-8">
      {/* Very large screens: centered horizontally and, when shorter than the screen, vertically. */}
      <div className={cn("mx-auto flex w-full max-w-[1520px] flex-col gap-3 2xl:my-auto", TRACKER_FIT_SCREEN_CLASS)}>
        {!isGameMaster ? (
          <p
            className="text-center text-sm text-white/60"
            role="status">
            {playerCanEditOwnInitiative
              ? t("playerPrepInitiativeNotice")
              : playerCanEditOwnConcentration
                ? t("playerConcentrationNotice")
                : t("playerReadOnlyNotice")}
          </p>
        ) : null}

        <InitiativeTrackerTable
          rows={visibleRows}
          mode={trackerMode}
          ownCharacterId={ownCharacterId}
          ownCharacterSheetHref={ownCharacterSheetHref}
          sessionCode={sessionCode}
          activeTurnRowId={battleStarted ? activeTurnRowId : null}
          initiativeLocked={battleStarted || (!isGameMaster && !playerCanEditOwnInitiative)}
          columnLabels={{
            initiative: t("initiative"),
            character: t("character"),
            hitPoints: t("hitPoints"),
            armorClass: t("armorClass"),
            condition: t("condition"),
            group: t("group"),
            visible: t("visible"),
          }}
          getSheetHref={getSheetHref}
          onUpdateRow={isGameMaster ? updateRow : playerCanEditOwnInitiative ? playerUpdateRow : undefined}
          onAddCondition={isGameMaster ? addCondition : undefined}
          onRemoveCondition={isGameMaster ? removeCondition : undefined}
          onClearConditions={isGameMaster ? clearConditions : undefined}
          customEffects={
            isGameMaster
              ? {
                  catalog: customEffectCatalog,
                  createLabel: t("customEffectCreate"),
                  createFromSearchLabel: (name: string) => t("customEffectCreateFromSearch", { name }),
                  nameLabel: t("customEffectName"),
                  namePlaceholder: t("customEffectNamePlaceholder"),
                  descriptionLabel: t("customEffectDescription"),
                  descriptionPlaceholder: t("customEffectDescriptionPlaceholder"),
                  addConfirmLabel: t("customEffectAddConfirm"),
                  nameRequiredLabel: t("customEffectNameRequired"),
                  sectionLabel: t("customEffectSection"),
                  onAdd: addCustomEffect,
                  onRemove: removeCustomEffect,
                }
              : undefined
          }
          onSetStateLink={isGameMaster ? setStateLink : undefined}
          onAddConcentrationStates={
            isGameMaster || playerCanEditOwnConcentration
              ? (row) => {
                  if (!row.concentration) return;
                  setConcentrationStatesRequest({ rowId: row.id, concentration: row.concentration });
                }
              : undefined
          }
          onHitPointsClick={isGameMaster && isSessionLaunched ? (row) => setHealthDialogRow(row) : undefined}
          battleStarted={battleStarted}
          currentRound={currentRound}
          onSetConcentration={
            isGameMaster || playerCanEditOwnConcentration ? handleSetConcentration : undefined
          }
          onOpenConcentrationSaveDialog={openConcentrationSaveDialogForRow}
          onRemoveFromInitiative={
            isGameMaster ? (rowId) => dispatchTrackerAction(removeInitiativeTrackerRow(rowId)) : undefined
          }
          onRemoveMultipleFromInitiative={
            isGameMaster ? (rowIds) => dispatchTrackerAction(removeInitiativeTrackerRows(rowIds)) : undefined
          }
          onUpdateMultipleRows={
            isGameMaster
              ? (rowIds, changes, playerDisplayName) =>
                  dispatchTrackerAction(updateInitiativeTrackerRowsBulk({ ids: rowIds, changes, playerDisplayName }))
              : undefined
          }
          getRowLabels={getRowLabels}
          rowsLabel={t("rowsRegion")}
          headerActions={
            isGameMaster && (canRemoveGroup || hasAddableCombatants) ? (
              <>
                {canRemoveGroup ? (
                  <RemoveCombatantGroupsDialog>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      aria-label={tInit("removeCombatantGroups")}>
                      <LayersMinus
                        className="size-4"
                        aria-hidden="true"
                      />
                      <span className="sr-only lg:not-sr-only">{tInit("removeCombatantGroups")}</span>
                    </Button>
                  </RemoveCombatantGroupsDialog>
                ) : null}
                {hasAddableCombatants ? (
                  <AddCombatantsDialog>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      aria-label={tInit("addCombatants")}>
                      <LayersPlus
                        className="size-4"
                        aria-hidden="true"
                      />
                      <span className="sr-only lg:not-sr-only">{tInit("addCombatants")}</span>
                    </Button>
                  </AddCombatantsDialog>
                ) : null}
              </>
            ) : undefined
          }
          groupedInitiativeLabels={
            isGameMaster && !battleStarted
              ? {
                  action: t("groupedInitiativeEnable"),
                  getSelectedCountLabel: (count) => t("groupedInitiativeSelectedCount", { count }),
                  initiativePlaceholder: t("groupedInitiativePlaceholder"),
                  apply: t("groupedInitiativeApply"),
                  clearSelection: t("groupedInitiativeClearSelection"),
                  clearSelectionShort: t("groupedInitiativeClearSelectionShort"),
                  selectAllRows: t("selectAllRows"),
                  selectAllRowsShort: t("selectAllRowsShort"),
                }
              : undefined
          }
          bulkVisibilityLabels={
            isGameMaster
              ? {
                  getSelectedCountLabel: (count) => t("groupedInitiativeSelectedCount", { count }),
                  selectAllRows: t("selectAllRows"),
                  selectAllRowsShort: t("selectAllRowsShort"),
                  clearSelection: t("groupedInitiativeClearSelection"),
                  clearSelectionShort: t("groupedInitiativeClearSelectionShort"),
                  selectionToolbar: t("selectionToolbar"),
                  title: t("bulkVisibilityDialog.title"),
                  description: t("bulkVisibilityDialog.description"),
                  showToPlayers: t("visibilityDialog.showToPlayers"),
                  playerDisplayName: t("bulkVisibilityDialog.playerDisplayName"),
                  playerDisplayNameHint: t("bulkVisibilityDialog.playerDisplayNameHint"),
                  playerDisplayNamePlaceholder: t("bulkVisibilityDialog.playerDisplayNamePlaceholder"),
                  fieldsTitle: t("visibilityDialog.title"),
                  emptySelection: t("bulkVisibilityDialog.emptySelection"),
                  configure: t("bulkVisibilityDialog.configure"),
                  configureShort: t("bulkVisibilityDialog.configureShort"),
                  accept: t("bulkVisibilityDialog.accept"),
                  cancel: t("visibilityDialog.cancel"),
                  leaveInitiative: t("bulkVisibilityDialog.leaveInitiative"),
                  fields: {
                    initiative: t("visibilityDialog.fields.initiative"),
                    name: t("visibilityDialog.fields.name"),
                    hitPoints: t("visibilityDialog.fields.hitPoints"),
                    lifeStatus: t("visibilityDialog.fields.lifeStatus"),
                    armorClass: t("visibilityDialog.fields.armorClass"),
                    conditions: t("visibilityDialog.fields.conditions"),
                    concentration: t("visibilityDialog.fields.concentration"),
                    groupLabel: t("visibilityDialog.fields.groupLabel"),
                  },
                }
              : undefined
          }
          turnControls={
            isGameMaster ? (
              <InitiativeTrackerTurnControls
                battleStarted={battleStarted}
                roundLabel={t("roundIndicator", { round: currentRound })}
                canGoPrevious={canGoPrevious}
                previousTurnState={previousTurnState}
                labels={{
                  startCombat: t("startCombat"),
                  cancelCombat: t("cancelCombat"),
                  cancelCombatConfirmTitle: t("cancelCombatConfirmTitle"),
                  cancelCombatConfirmDescription: t("cancelCombatConfirmDescription"),
                  cancelCombatConfirmAction: t("cancelCombatConfirmAction"),
                  cancelCombatCancelAction: t("cancelCombatCancelAction"),
                  endCombat: t("endCombat"),
                  endCombatShort: t("endCombatShort"),
                  endCombatConfirmTitle: t("endCombatConfirmTitle"),
                  endCombatConfirmDescription: t("endCombatConfirmDescription"),
                  endCombatConfirmAction: t("endCombatConfirmAction"),
                  endCombatCancelAction: t("endCombatCancelAction"),
                  previous: t("previousTurn"),
                  next: t("nextTurn"),
                  turnNavigation: t("turnNavigation"),
                  previousHintAvailable: t("previousTurnHintAvailable"),
                  previousHintLocked: t("previousTurnHintLocked"),
                  previousHintNoPrevious: t("previousTurnHintNoPrevious"),
                  prepHint: t("prepInitiativeHint"),
                  getMissingInitiativesLabel: (count) => t("missingInitiativesCount", { count }),
                  allInitiativesEntered: t("allInitiativesEntered"),
                  startMissingConfirmTitle: t("startMissingConfirmTitle"),
                  getStartMissingConfirmDescription: (count) => t("startMissingConfirmDescription", { count }),
                  startMissingConfirmAction: t("startMissingConfirmAction"),
                  startMissingCancelAction: t("startMissingCancelAction"),
                }}
                missingInitiativeCount={missingInitiativeCount}
                onStartCombat={() => {
                  flushPendingInitiativeInputs();
                  dispatchTrackerAction(startBattle());
                }}
                onCancelCombat={() => dispatchTrackerAction(endBattle(), { includeEnded: true })}
                onEndCombat={() => dispatchTrackerAction(endBattle(), { includeEnded: true })}
                onPrevious={() => dispatchTrackerAction(previousBattleTurn())}
                onNext={() => dispatchTrackerAction(nextBattleTurn())}
              />
            ) : battleStarted ? (
              <InitiativeTrackerRoundFooter roundLabel={t("roundIndicator", { round: currentRound })} />
            ) : null
          }
          newlyCombatantRevealedLabel={!isGameMaster ? t("newlyCombatantRevealed") : undefined}
          missingInitiativeLabel={isGameMaster && !battleStarted ? t("missingInitiativeRow") : undefined}
        />

        {isGameMaster && isSessionLaunched ? (
          <InitiativeTrackerHealthDialog
            row={healthDialogRow}
            open={healthDialogRow != null}
            onOpenChange={(open) => {
              if (!open) {
                setHealthDialogRow(null);
              }
            }}
            sessionCode={sessionCode}
            onTrackerRowUpdate={(rowId, changes) => updateRow(rowId, changes)}
          />
        ) : null}

        {battleStarted && concentrationStatesRequest && (isGameMaster || (playerCanEditOwnConcentration && sessionCode)) ? (
          <ConcentrationStatesDialog
            key={`${concentrationStatesRequest.rowId}:${concentrationStatesRequest.concentration.id}`}
            casterRowId={concentrationStatesRequest.rowId}
            concentration={concentrationStatesRequest.concentration}
            playerSessionCode={isGameMaster ? undefined : sessionCode ?? undefined}
            onClose={() => setConcentrationStatesRequest(null)}
          />
        ) : null}
        {concentrationSaveDialogRow?.concentration && concentrationSaveDialogRow.pendingConcentrationCheck ? (
          <ConcentrationSaveDialog
            open
            onOpenChange={(open) => {
              if (!open) {
                setConcentrationSaveDialogRow(null);
              }
            }}
            characterName={characterName(
              concentrationSaveDialogRow.firstname,
              concentrationSaveDialogRow.lastname,
              concentrationSaveDialogRow.surname,
            )}
            concentration={concentrationSaveDialogRow.concentration}
            pendingCheck={concentrationSaveDialogRow.pendingConcentrationCheck}
            allowLater={!isSessionParticipantTrackerRow(concentrationSaveDialogRow)}
            requireResolution={isSessionParticipantTrackerRow(concentrationSaveDialogRow)}
            onResolve={(result) => handleResolvePendingConcentrationCheck(concentrationSaveDialogRow, result)}
          />
        ) : null}
      </div>
    </main>
  );
}
