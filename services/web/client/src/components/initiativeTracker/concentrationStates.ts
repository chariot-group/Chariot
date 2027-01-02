import { buildConditionEntry } from "@/components/initiativeTracker/conditionDuration";
import { CONDITIONS } from "@/components/initiativeTracker/constants";
import {
  buildCustomEffectEntry,
  customEffectNamesMatch,
  upsertCustomEffectDefinition,
} from "@/components/initiativeTracker/customEffects";
import { buildConcentrationLink, type StateLinkFields } from "@/components/initiativeTracker/stateLinks";
import { filterRowsForPlayerView, isSessionParticipantTrackerRow } from "@/components/initiativeTracker/utils";
import type { AppStore } from "@/store";
import {
  applyTrackerState,
  selectBattleStarted,
  selectCustomEffectCatalog,
  selectInitiativeTrackerRows,
  setCustomEffectCatalog,
  type InitiativeTrackerRow,
  type selectSessionParticipants,
} from "@/store/slices/sessionSlice";

/** State given by a concentration spell. A custom effect is identified by its name: players have no catalog. */
export type ConcentrationStateChoice =
  | { kind: "condition"; condition: string }
  | { kind: "customEffect"; name: string };

export interface ConcentrationStatesRequest {
  concentrationId?: string;
  /** Combatants receiving the state. */
  targetRowIds: string[];
  /** Combatants losing it, when they had it from this concentration. */
  removedRowIds?: string[];
  state: ConcentrationStateChoice;
}

export interface PlayerConcentrationStatesPayload extends ConcentrationStatesRequest {
  characterId: string;
}

/** One state given by a concentration to one combatant. */
export interface LinkedConcentrationState {
  rowId: string;
  state: ConcentrationStateChoice;
}

export function isSameStateChoice(left: ConcentrationStateChoice, right: ConcentrationStateChoice): boolean {
  if (left.kind === "condition") return right.kind === "condition" && left.condition === right.condition;
  return right.kind === "customEffect" && customEffectNamesMatch(left.name, right.name);
}

/** States given by a concentration, read from the links (GM) or from the disclosed sources (player). */
export function listLinkedConcentrationStates(
  rows: InitiativeTrackerRow[],
  concentrationId: string | undefined,
): LinkedConcentrationState[] {
  if (!concentrationId) return [];
  const isLinked = ({ link, source }: StateLinkFields) =>
    (link?.kind === "concentration" ? link.concentrationId : source?.concentrationId) === concentrationId;
  return rows.flatMap((row) => [
    ...(row.conditions ?? [])
      .filter(isLinked)
      .map(({ condition }) => ({ rowId: row.id, state: { kind: "condition" as const, condition } })),
    ...(row.customEffects ?? [])
      .filter(isLinked)
      .map(({ name }) => ({ rowId: row.id, state: { kind: "customEffect" as const, name } })),
  ]);
}

/** What the boxes change: every change counts, unchecking the last combatant included. */
export function resolveTargetChanges(
  rowIds: string[],
  currentRowIds: Set<string>,
  checkedByHand: Record<string, boolean>,
) {
  const checkedRowIds = rowIds.filter((rowId) => checkedByHand[rowId] ?? currentRowIds.has(rowId));
  const targetRowIds = checkedRowIds.filter((rowId) => !currentRowIds.has(rowId));
  const removedRowIds = rowIds.filter((rowId) => currentRowIds.has(rowId) && !checkedRowIds.includes(rowId));
  return { checkedRowIds, targetRowIds, removedRowIds, hasChanges: targetRowIds.length + removedRowIds.length > 0 };
}

/**
 * What the player gave during their current concentration. Needed for combatants whose states are hidden from them
 * (NPCs by default): the snapshot cannot tell. Only the latest concentration is kept.
 */
let playerAnswers: { concentrationId: string; states: LinkedConcentrationState[] } | null = null;

export function rememberPlayerConcentrationStates({
  concentrationId,
  targetRowIds,
  removedRowIds = [],
  state,
}: ConcentrationStatesRequest): void {
  if (!concentrationId) return;
  const changedRowIds = [...targetRowIds, ...removedRowIds];
  const previous = playerAnswers?.concentrationId === concentrationId ? playerAnswers.states : [];
  playerAnswers = {
    concentrationId,
    states: [
      ...previous.filter((entry) => !changedRowIds.includes(entry.rowId) || !isSameStateChoice(entry.state, state)),
      ...targetRowIds.map((rowId) => ({ rowId, state })),
    ],
  };
}

/** Player view: disclosed states, completed by the player's own answers where states are hidden. */
export function listPlayerConcentrationStates(
  rows: InitiativeTrackerRow[],
  concentrationId: string | undefined,
): LinkedConcentrationState[] {
  const hiddenRowIds = new Set(rows.filter((row) => !row.playerFieldVisibility.conditions).map((row) => row.id));
  const answers = concentrationId && playerAnswers?.concentrationId === concentrationId ? playerAnswers.states : [];
  return [
    ...listLinkedConcentrationStates(rows, concentrationId),
    ...answers.filter(({ rowId }) => hiddenRowIds.has(rowId)),
  ];
}

type TrackerStore = Pick<AppStore, "getState" | "dispatch">;

/**
 * FR-tracker-concentration (Linked States) — GM client only: gives a state to several combatants (or takes it
 * back), tied to the current concentration of `casterRowId`. Returns false, changing nothing, when that concentration is over.
 */
export function applyConcentrationStates(
  store: TrackerStore,
  casterRowId: string,
  { concentrationId, targetRowIds, removedRowIds = [], state: choice }: ConcentrationStatesRequest,
): boolean {
  const state = store.getState();
  const concentration = selectInitiativeTrackerRows(state).find((row) => row.id === casterRowId)?.concentration;
  if (!selectBattleStarted(state) || !concentration || concentration.id !== concentrationId) return false;
  if (targetRowIds.length === 0 && removedRowIds.length === 0) return false;

  const link = buildConcentrationLink(casterRowId, concentration);
  if (choice.kind === "condition") {
    const condition = CONDITIONS.find((candidate) => candidate === choice.condition);
    if (!condition) return false;
    store.dispatch(
      applyTrackerState({
        rowIds: targetRowIds,
        removeFromRowIds: removedRowIds,
        condition: buildConditionEntry(condition, undefined, link),
      }),
    );
    return true;
  }

  const result = upsertCustomEffectDefinition(selectCustomEffectCatalog(state), { name: choice.name });
  if (!result.ok) return false;
  store.dispatch(setCustomEffectCatalog(result.catalog));
  store.dispatch(
    applyTrackerState({
      rowIds: targetRowIds,
      removeFromRowIds: removedRowIds,
      customEffect: buildCustomEffectEntry(result.definition, undefined, link),
    }),
  );
  return true;
}

/**
 * Applies a player's answer, received by the GM client: only for their own character, its current concentration and
 * the combatants they can see.
 */
export function applyPlayerConcentrationStates(
  store: TrackerStore,
  participants: ReturnType<typeof selectSessionParticipants>,
  userId: string,
  { characterId, ...request }: PlayerConcentrationStatesPayload,
): boolean {
  const participant = participants.find((candidate) => candidate.userId === userId);
  if (!participant || participant.status === "gameMaster" || participant.characterId !== characterId) return false;

  const rows = selectInitiativeTrackerRows(store.getState());
  const caster = rows.find((row) => row.characterId === characterId && isSessionParticipantTrackerRow(row));
  if (!caster || !request.concentrationId || !Array.isArray(request.targetRowIds) || !request.state) return false;

  const visibleRowIds = filterRowsForPlayerView(rows).map((row) => row.id);
  const keepVisible = (rowIds: string[] = []) => visibleRowIds.filter((rowId) => rowIds.includes(rowId));
  return applyConcentrationStates(store, caster.id, {
    ...request,
    targetRowIds: keepVisible(request.targetRowIds),
    removedRowIds: keepVisible(request.removedRowIds),
  });
}
