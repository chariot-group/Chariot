import { createSelector, createSlice, PayloadAction } from "@reduxjs/toolkit";
import type { RootState } from "@/store/index";
import type { SessionParticipant, SessionStatus } from "@/services/SessionService";
import type { NPC } from "@/types/character";
import {
  ROUND_DURATION_SECONDS,
  durationToRemainingSeconds,
  removeUntilCombatEndConditions,
  tickConditionEntries,
} from "@/components/initiativeTracker/conditionDuration";
import { SESSION_PARTICIPANTS_GROUP_ID } from "@/components/initiativeTracker/constants";
import { SESSION_PARTICIPANT_NAME_LOADING } from "@/lib/formatSessionParticipantUserLabel";
import { toLocaleAgnosticPath } from "@/lib/sessionInAppNavigation";
import {
  buildBattleTurnKey,
  canUndoBattleTurn,
  defaultPlayerDisplayNameForRow,
  getInitiativeTrackerRowStatus,
  isSessionParticipantTrackerRow,
  sortInitiativeTrackerRows,
} from "@/components/initiativeTracker/utils";
import {
  computeConcentrationCheckFromHpChange,
  normalizePendingConcentrationCheck,
  normalizeTrackerConcentration,
} from "@/components/initiativeTracker/concentration.utils";
import {
  normalizeCustomEffectCatalog,
  normalizeCustomEffectEntries,
  type InitiativeTrackerCustomEffectEntry,
  type TrackerCustomEffectDefinition,
} from "@/components/initiativeTracker/customEffects";
import {
  captureLinkedConcentrations,
  isLinkMaintained,
  normalizeStateLinkFields,
  reconcileStateLinks,
  type StateLink,
  type StateLinkFields,
  type TrackerStateRef,
} from "@/components/initiativeTracker/stateLinks";

/** FR-tracker-concentration — sort actif suivi sur la ligne tracker (non persisté fiche). */
export interface TrackerConcentration {
  /** Identifies this concentration: kept on rename, renewed when the spell is replaced (linked states). */
  id?: string;
  spellName: string;
  spellLevel?: number;
  className?: string;
  sinceRound?: number;
}

/** FR-tracker-concentration — rappel de jet CON en attente de résolution. */
export interface PendingConcentrationCheck {
  damageAmount: number;
  dc: number;
}

export interface SessionInitBattleDraft {
  showAllOpponents: boolean;
  allowPlayerInitiativeInput: boolean;
  selectedGroupIds: string[];
  expandedGroupIds: string[];
  excludedMembersByGroup: Record<string, string[]>;
}

export type InitiativeTrackerCondition =
  | "none"
  | "prone"
  | "grappled"
  | "deafened"
  | "blinded"
  | "charmed"
  | "frightened"
  | "poisoned"
  | "restrained"
  | "stunned"
  | "incapacitated"
  | "unconscious"
  | "invisible"
  | "paralyzed"
  | "petrified";

export type InitiativeTrackerConditionDurationUnit = "seconds" | "minutes" | "hours" | "rounds" | "untilCombatEnd";

export interface InitiativeTrackerConditionDuration {
  amount: number;
  unit: InitiativeTrackerConditionDurationUnit;
}

export interface InitiativeTrackerConditionEntry extends StateLinkFields {
  condition: Exclude<InitiativeTrackerCondition, "none">;
  duration?: InitiativeTrackerConditionDuration;
  /** Temps restant en secondes de jeu (minimum 6 s). */
  remainingSeconds?: number;
}

export function normalizeInitiativeTrackerConditionEntry(entry: unknown): InitiativeTrackerConditionEntry | null {
  if (typeof entry === "string" && entry !== "none") {
    return { condition: entry as Exclude<InitiativeTrackerCondition, "none"> };
  }

  if (!entry || typeof entry !== "object" || !("condition" in entry)) {
    return null;
  }

  const candidate = entry as InitiativeTrackerConditionEntry;
  if (!candidate.condition) {
    return null;
  }

  const base = { condition: candidate.condition, ...normalizeStateLinkFields(candidate) };

  if (!candidate.duration) {
    return base;
  }

  const { amount, unit } = candidate.duration;
  if (unit === "untilCombatEnd") {
    return { ...base, duration: { amount: 1, unit } };
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    return base;
  }

  const duration = { amount, unit };
  return {
    ...base,
    duration,
    remainingSeconds: durationToRemainingSeconds(duration),
  };
}

export type InitiativeTrackerRowKind = "player" | "npc";

/** FR-session-combat-navigation / FR-tracker-vital-status — champs visibles pour les joueurs sur une ligne du tracker. */
export interface InitiativeTrackerPlayerFieldVisibility {
  initiative: boolean;
  name: boolean;
  hitPoints: boolean;
  lifeStatus: boolean;
  armorClass: boolean;
  conditions: boolean;
  concentration: boolean;
  groupLabel: boolean;
}

export const DEFAULT_NPC_PLAYER_FIELD_VISIBILITY: InitiativeTrackerPlayerFieldVisibility = {
  initiative: false,
  name: true,
  hitPoints: false,
  lifeStatus: false,
  armorClass: false,
  conditions: false,
  concentration: false,
  groupLabel: false,
};

export const DEFAULT_PLAYER_PLAYER_FIELD_VISIBILITY: InitiativeTrackerPlayerFieldVisibility = {
  initiative: true,
  name: true,
  hitPoints: true,
  lifeStatus: true,
  armorClass: true,
  conditions: true,
  concentration: true,
  groupLabel: true,
};

export function defaultPlayerFieldVisibilityForKind(
  kind: InitiativeTrackerRowKind,
  groupId?: string,
): InitiativeTrackerPlayerFieldVisibility {
  if (kind === "player" && groupId === SESSION_PARTICIPANTS_GROUP_ID) {
    return { ...DEFAULT_PLAYER_PLAYER_FIELD_VISIBILITY };
  }
  return { ...DEFAULT_NPC_PLAYER_FIELD_VISIBILITY };
}

export function normalizePlayerFieldVisibility(
  value: Partial<InitiativeTrackerPlayerFieldVisibility> | undefined,
  kind: InitiativeTrackerRowKind,
  groupId: string = "",
): InitiativeTrackerPlayerFieldVisibility {
  if (kind === "player" && groupId === SESSION_PARTICIPANTS_GROUP_ID) {
    return { ...DEFAULT_PLAYER_PLAYER_FIELD_VISIBILITY };
  }

  const defaults = defaultPlayerFieldVisibilityForKind(kind, groupId);
  if (!value || typeof value !== "object") {
    return defaults;
  }
  return {
    initiative: typeof value.initiative === "boolean" ? value.initiative : defaults.initiative,
    name: typeof value.name === "boolean" ? value.name : defaults.name,
    hitPoints: typeof value.hitPoints === "boolean" ? value.hitPoints : defaults.hitPoints,
    lifeStatus: typeof value.lifeStatus === "boolean" ? value.lifeStatus : defaults.lifeStatus,
    armorClass: typeof value.armorClass === "boolean" ? value.armorClass : defaults.armorClass,
    conditions: typeof value.conditions === "boolean" ? value.conditions : defaults.conditions,
    concentration: typeof value.concentration === "boolean" ? value.concentration : defaults.concentration,
    groupLabel: typeof value.groupLabel === "boolean" ? value.groupLabel : defaults.groupLabel,
  };
}

/** FR-session-combat-navigation / FR-session-gm-guest-character / FR-session-player-companion-combatants — seuls les PJ non-MJ du groupe « participants session » sont non masquables. */
export function applyPlayerRowVisibilityRules(row: InitiativeTrackerRow): InitiativeTrackerRow {
  if (!isSessionParticipantTrackerRow(row) || row.isGmGuest || row.isPlayerCompanion) {
    return row;
  }
  return {
    ...row,
    visible: true,
    playerFieldVisibility: { ...DEFAULT_PLAYER_PLAYER_FIELD_VISIBILITY },
  };
}

/** FR-session-combat-navigation — snapshot diffusé par le MJ aux joueurs via WebSocket. */
export interface BattleStateSnapshot {
  initiativeTrackerRows: InitiativeTrackerRow[];
  battleInitialized: boolean;
  battleStarted: boolean;
  activeTurnRowId: string | null;
  currentRound: number;
  allowPlayerInitiativeInput: boolean;
}

export interface InitiativeTrackerRow {
  id: string;
  characterId: string;
  firstname: string;
  lastname: string;
  surname: string;
  avatar: string;
  initiative: number;
  /** FR-combat-initiative-tracker — miroir de `stats.initiative` (bonus fiche). */
  initiativeModifier: number;
  hitPoints: number;
  maxHitPoints: number;
  tempHitPoints: number;
  armorClass: number;
  conditions: InitiativeTrackerConditionEntry[];
  /** FR-tracker-custom-effects — instances d'effets custom appliquées à la ligne. */
  customEffects?: InitiativeTrackerCustomEffectEntry[];
  groupId: string;
  groupLabel: string;
  visible: boolean;
  /** FR-session-combat-navigation — alias affiché aux joueurs quand le vrai nom est masqué (non persisté sur la fiche). */
  playerDisplayName: string;
  /** FR-session-combat-navigation — visibilité granulaire des champs pour la vue joueur. */
  playerFieldVisibility: InitiativeTrackerPlayerFieldVisibility;
  /** FR-tracker-vital-status — discriminant pour appliquer la règle de mort/inconscience adaptée. */
  kind: InitiativeTrackerRowKind;
  /** FR-tracker-vital-status — miroir de `deathSaves.failures` (uniquement pertinent pour `kind === 'player'`). */
  deathSavesFailures: number;
  /** FR-session-gm-guest-character — personnage MJ promu temporairement dans le groupe participants session. */
  isGmGuest?: boolean;
  /** FR-session-player-companion-combatants — PNJ lié d'un PJ assigné, combattant de session. */
  isPlayerCompanion?: boolean;
  /** FR-tracker-concentration — sort de concentration actif (état tracker-only). */
  concentration?: TrackerConcentration | null;
  /** FR-tracker-concentration — rappel de jet CON en attente. */
  pendingConcentrationCheck?: PendingConcentrationCheck | null;
}

/** FR-combat-initiative-tracker / FR-session-combat-navigation — fabrique une ligne tracker (setup ou ajout en cours de combat). */
export function createInitiativeTrackerRow(input: {
  groupId: string;
  groupLabel: string;
  characterId: string;
  firstname: string;
  lastname: string;
  surname: string;
  avatar?: string;
  initiative?: number;
  initiativeModifier?: number;
  hitPoints: number;
  maxHitPoints: number;
  tempHitPoints?: number;
  armorClass: number;
  kind: InitiativeTrackerRowKind;
  deathSavesFailures?: number;
  visible?: boolean;
  playerFieldVisibility?: InitiativeTrackerPlayerFieldVisibility;
}): InitiativeTrackerRow {
  const firstname = input.firstname ?? "";
  const lastname = input.lastname ?? "";
  const surname = input.surname ?? "";
  const gmName = defaultPlayerDisplayNameForRow({ firstname, lastname, surname });
  const initiativeModifier = Number.isFinite(input.initiativeModifier) ? Number(input.initiativeModifier) : 0;

  return {
    id: `${input.groupId}:${input.characterId}`,
    characterId: input.characterId,
    firstname,
    lastname,
    surname,
    avatar: input.avatar ?? "",
    // Seed with modifier so the editable roll field shows 0 (total = roll + mod).
    initiative: input.initiative ?? initiativeModifier,
    initiativeModifier,
    hitPoints: input.hitPoints,
    maxHitPoints: input.maxHitPoints,
    tempHitPoints: input.tempHitPoints ?? 0,
    armorClass: input.armorClass,
    conditions: [],
    customEffects: [],
    concentration: null,
    pendingConcentrationCheck: null,
    groupId: input.groupId,
    groupLabel: input.groupLabel,
    visible: input.visible ?? true,
    playerDisplayName: gmName,
    playerFieldVisibility:
      input.playerFieldVisibility ?? defaultPlayerFieldVisibilityForKind(input.kind, input.groupId),
    kind: input.kind,
    deathSavesFailures: input.deathSavesFailures ?? 0,
  };
}

const initialInitBattleDraft: SessionInitBattleDraft = {
  showAllOpponents: false,
  allowPlayerInitiativeInput: false,
  selectedGroupIds: [],
  expandedGroupIds: [],
  excludedMembersByGroup: {},
};

export interface CurrentSessionState {
  code: string | null;
  campaignId: string | null;
  isInSession: boolean;
  status: SessionStatus | null;
  expiresAt: string | null;
  participants: SessionParticipant[];
  tokensByUser: Record<string, number>;
  initBattleDraft: SessionInitBattleDraft;
  initiativeTrackerRows: InitiativeTrackerRow[];
  battleInitialized: boolean;
  battleStarted: boolean;
  /** Id de la ligne dont c'est le tour (null tant que le combat n'est pas lancé). */
  activeTurnRowId: string | null;
  /** Numéro de tour de combat (incrémenté quand tous les participants ont joué). */
  currentRound: number;
  /** Clés `${round}:${rowId}` des tours où une action tracker a été effectuée. */
  turnsWithActions: string[];
  /** Incrémenté à chaque synchro WS distante pour une fiche (temps réel hors rechargement). */
  characterSheetRemoteVersions: Record<string, number>;
  /** FR-session-combat-navigation — dernière fiche consultée par le MJ pendant la session (chemin absolu avec locale). */
  lastConsultedSheetPath: string | null;
  /** Libellés affichables des participants (username ou prénom + nom). */
  participantDisplayNames: Record<string, string>;
  /** FR-session-gm-guest-character — IDs des personnages MJ temporairement promus dans le groupe participants session. */
  gmGuestCharacterIds: string[];
  /** FR-session-player-companion-combatants — PNJ liés des PJ assignés (dérivés, non persistés). */
  sessionCompanionNpcs: NPC[];
  /** FR-session-lobby-modal — contrôle l'ouverture de la modale lobby session (non persisté). */
  sessionLobbyOpen: boolean;
  /** FR-tracker-custom-effects — catalogue d'effets custom réutilisable pendant la session. */
  customEffectCatalog: TrackerCustomEffectDefinition[];
  /** FR-session-lobby-modal — code de la dernière session quittée (pré-remplit le dialog de retour). */
  lastLeftSessionCode: string | null;
}

const initialState: CurrentSessionState = {
  code: null,
  campaignId: null,
  isInSession: false,
  status: null,
  expiresAt: null,
  participants: [],
  tokensByUser: {},
  initBattleDraft: initialInitBattleDraft,
  initiativeTrackerRows: [],
  battleInitialized: false,
  battleStarted: false,
  activeTurnRowId: null,
  currentRound: 1,
  turnsWithActions: [],
  characterSheetRemoteVersions: {},
  lastConsultedSheetPath: null,
  participantDisplayNames: {},
  gmGuestCharacterIds: [],
  sessionCompanionNpcs: [],
  sessionLobbyOpen: false,
  customEffectCatalog: [],
  lastLeftSessionCode: null,
};

const normalizeTrackerRow = (row: InitiativeTrackerRow): InitiativeTrackerRow => {
  const kind = row.kind === "player" || row.kind === "npc" ? row.kind : "npc";
  const gmName = defaultPlayerDisplayNameForRow(row);
  const rawAlias = typeof row.playerDisplayName === "string" ? row.playerDisplayName.trim() : "";
  return applyPlayerRowVisibilityRules({
    ...row,
    kind,
    initiativeModifier: Number.isFinite(row.initiativeModifier) ? Number(row.initiativeModifier) : 0,
    concentration: normalizeTrackerConcentration(row.concentration),
    pendingConcentrationCheck: normalizePendingConcentrationCheck(row.pendingConcentrationCheck),
    customEffects: normalizeCustomEffectEntries(row.customEffects),
    playerDisplayName: rawAlias.length > 0 ? rawAlias : gmName,
    playerFieldVisibility: normalizePlayerFieldVisibility(row.playerFieldVisibility, kind, row.groupId),
    visible: row.visible,
  });
};

const clearConcentrationIfIncapacitated = (row: InitiativeTrackerRow): void => {
  const status = getInitiativeTrackerRowStatus(row);
  if (status === "dead" || status === "unconscious") {
    row.concentration = null;
    row.pendingConcentrationCheck = null;
  }
};

const applyConcentrationHpSideEffects = (
  row: InitiativeTrackerRow,
  previous: Pick<InitiativeTrackerRow, "hitPoints" | "tempHitPoints" | "concentration">,
  battleStarted: boolean,
): void => {
  clearConcentrationIfIncapacitated(row);
  if (!battleStarted || !row.concentration) return;

  const pending = computeConcentrationCheckFromHpChange(previous, row);
  if (pending) {
    row.pendingConcentrationCheck = pending;
  }
};

const mergePlayerFieldVisibilityChange = (
  row: InitiativeTrackerRow,
  nextVisibility: Partial<InitiativeTrackerPlayerFieldVisibility> | undefined,
) => {
  if (!nextVisibility) return row.playerFieldVisibility;
  return {
    ...row.playerFieldVisibility,
    ...nextVisibility,
  };
};

const purgeTurnKeysForRows = (turnsWithActions: string[], rowIds: Set<string>): string[] => {
  return turnsWithActions.filter((key) => {
    const rowId = key.slice(key.indexOf(":") + 1);
    return !rowIds.has(rowId);
  });
};

/** Shared leave-initiative cleanup for one or many rows (FR-combat-initiative-tracker). */
const removeTrackerRowsById = (state: CurrentSessionState, rowIdList: string[]) => {
  const rowIds = new Set(rowIdList);
  if (rowIds.size === 0) return;

  const beforeLength = state.initiativeTrackerRows.length;
  const removedActiveTurn = state.activeTurnRowId != null && rowIds.has(state.activeTurnRowId);
  const linkedConcentrations = captureLinkedConcentrations(state.initiativeTrackerRows);
  state.initiativeTrackerRows = state.initiativeTrackerRows.filter((row) => !rowIds.has(row.id));
  if (state.initiativeTrackerRows.length === beforeLength) return;
  reconcileStateLinks(state.initiativeTrackerRows, linkedConcentrations);

  state.turnsWithActions = purgeTurnKeysForRows(state.turnsWithActions, rowIds);

  if (state.initiativeTrackerRows.length === 0) {
    state.battleInitialized = false;
    resetBattleTurnState(state);
    return;
  }

  if (state.battleStarted) {
    const sorted = sortInitiativeTrackerRows(state.initiativeTrackerRows);
    const activeStillPresent = state.activeTurnRowId ? sorted.some((row) => row.id === state.activeTurnRowId) : false;
    if (removedActiveTurn || !activeStillPresent) {
      state.activeTurnRowId = findFirstAliveRowId(sorted);
    }
    markActiveTurnWithActions(state);
  }
};

const resetBattleTurnState = (state: CurrentSessionState) => {
  state.battleStarted = false;
  state.activeTurnRowId = null;
  state.currentRound = 1;
  state.turnsWithActions = [];
};

const markActiveTurnWithActions = (state: CurrentSessionState) => {
  if (!state.battleStarted || !state.activeTurnRowId) return;

  const turnKey = buildBattleTurnKey(state.currentRound, state.activeTurnRowId);
  if (!state.turnsWithActions.includes(turnKey)) {
    state.turnsWithActions.push(turnKey);
  }
};

const tickAllInitiativeTrackerConditions = (state: CurrentSessionState, deltaSeconds: number) => {
  const linkedConcentrations = captureLinkedConcentrations(state.initiativeTrackerRows);
  for (const row of state.initiativeTrackerRows) {
    row.conditions = tickConditionEntries(row.conditions ?? [], deltaSeconds);
    row.customEffects = tickConditionEntries(row.customEffects ?? [], deltaSeconds);
  }
  reconcileStateLinks(state.initiativeTrackerRows, linkedConcentrations);
};

const clearUntilCombatEndConditions = (state: CurrentSessionState) => {
  for (const row of state.initiativeTrackerRows) {
    row.conditions = removeUntilCombatEndConditions(row.conditions ?? []);
    row.customEffects = removeUntilCombatEndConditions(row.customEffects ?? []);
  }
};

const isRowDead = (row: InitiativeTrackerRow): boolean => getInitiativeTrackerRowStatus(row) === "dead";

const findFirstAliveRowId = (sortedRows: InitiativeTrackerRow[]): string | null => {
  const alive = sortedRows.find((row) => !isRowDead(row));
  return alive?.id ?? null;
};

/**
 * FR-tracker-vital-status — retourne le prochain tour vivant en respectant l'ordre tri\u00e9 et le wrap.
 * `wrapped: true` indique qu'au moins un wrap a eu lieu et qu'un seul tick de round doit \u00eatre appliqu\u00e9.
 */
const findNextAliveTurn = (
  sortedRows: InitiativeTrackerRow[],
  activeTurnRowId: string | null,
): { rowId: string; wrapped: boolean } | null => {
  if (sortedRows.length === 0) return null;
  if (sortedRows.every(isRowDead)) return null;

  const currentIndex = sortedRows.findIndex((row) => row.id === activeTurnRowId);
  const safeIndex = currentIndex >= 0 ? currentIndex : 0;

  let wrapped = false;
  for (let offset = 1; offset <= sortedRows.length; offset += 1) {
    const rawIndex = safeIndex + offset;
    const wrappedIndex = rawIndex % sortedRows.length;
    if (rawIndex >= sortedRows.length) {
      wrapped = true;
    }
    const candidate = sortedRows[wrappedIndex];
    if (candidate && !isRowDead(candidate)) {
      return { rowId: candidate.id, wrapped };
    }
  }

  return null;
};

const findPreviousAliveTurn = (
  sortedRows: InitiativeTrackerRow[],
  activeTurnRowId: string | null,
  currentRound: number,
): { rowId: string; wrapped: boolean } | null => {
  if (sortedRows.length === 0 || !activeTurnRowId) return null;
  if (sortedRows.every(isRowDead)) return null;

  const currentIndex = sortedRows.findIndex((row) => row.id === activeTurnRowId);
  const safeIndex = currentIndex >= 0 ? currentIndex : 0;

  let wrapped = false;
  for (let offset = 1; offset <= sortedRows.length; offset += 1) {
    const rawIndex = safeIndex - offset;
    if (rawIndex < 0) {
      wrapped = true;
      if (currentRound <= 1) return null;
    }
    const wrappedIndex = ((rawIndex % sortedRows.length) + sortedRows.length) % sortedRows.length;
    const candidate = sortedRows[wrappedIndex];
    if (candidate && !isRowDead(candidate)) {
      return { rowId: candidate.id, wrapped };
    }
  }

  return null;
};

const sessionSlice = createSlice({
  name: "session",
  initialState,
  reducers: {
    setCurrentSession: (state, action: PayloadAction<{ code: string; campaignId: string }>) => {
      if (state.code !== action.payload.code) {
        state.customEffectCatalog = [];
      }
      state.code = action.payload.code;
      state.campaignId = action.payload.campaignId;
      state.isInSession = true;
    },
    clearCurrentSession: (state) => {
      state.code = null;
      state.campaignId = null;
      state.isInSession = false;
      state.status = null;
      state.expiresAt = null;
      state.participants = [];
      state.tokensByUser = {};
      state.initBattleDraft = initialInitBattleDraft;
      state.initiativeTrackerRows = [];
      state.battleInitialized = false;
      resetBattleTurnState(state);
      state.characterSheetRemoteVersions = {};
      state.lastConsultedSheetPath = null;
      state.participantDisplayNames = {};
      state.gmGuestCharacterIds = [];
      state.sessionCompanionNpcs = [];
      state.customEffectCatalog = [];
    },
    setLastLeftSessionCode: (state, action: PayloadAction<string | null>) => {
      state.lastLeftSessionCode = action.payload;
    },
    setSessionStatus: (state, action: PayloadAction<SessionStatus>) => {
      state.status = action.payload;
    },
    setSessionExpiresAt: (state, action: PayloadAction<string | null>) => {
      state.expiresAt = action.payload;
    },
    setSessionParticipants: (state, action: PayloadAction<SessionParticipant[]>) => {
      state.participants = action.payload;
    },
    /** Retire un participant du roster (ex. événement WS hors page session). */
    removeSessionParticipantByUserId: (state, action: PayloadAction<string>) => {
      const userId = action.payload;
      state.participants = state.participants.filter((p) => p.userId !== userId);
      delete state.participantDisplayNames[userId];
    },
    mergeSessionParticipantDisplayNames: (state, action: PayloadAction<Record<string, string>>) => {
      for (const [userId, label] of Object.entries(action.payload)) {
        const trimmed = label?.trim();
        if (!trimmed || trimmed === SESSION_PARTICIPANT_NAME_LOADING) continue;
        state.participantDisplayNames[userId] = trimmed;
      }
    },
    pruneSessionParticipantDisplayNames: (state) => {
      const activeUserIds = new Set(state.participants.map((p) => p.userId));
      for (const userId of Object.keys(state.participantDisplayNames)) {
        if (!activeUserIds.has(userId)) {
          delete state.participantDisplayNames[userId];
        }
      }
    },
    setSessionTokensByUser: (state, action: PayloadAction<Record<string, number>>) => {
      state.tokensByUser = action.payload;
    },
    setSessionInitBattleDraft: (state, action: PayloadAction<Partial<SessionInitBattleDraft>>) => {
      state.initBattleDraft = {
        ...state.initBattleDraft,
        ...action.payload,
      };
    },
    resetSessionInitBattleDraft: (state) => {
      state.initBattleDraft = initialInitBattleDraft;
    },
    setInitiativeTrackerRows: (state, action: PayloadAction<InitiativeTrackerRow[]>) => {
      state.initiativeTrackerRows = action.payload.map(normalizeTrackerRow);
      state.battleInitialized = action.payload.length > 0;
      resetBattleTurnState(state);
    },
    appendInitiativeTrackerRows: (state, action: PayloadAction<InitiativeTrackerRow[]>) => {
      const existingCharacterIds = new Set(state.initiativeTrackerRows.map((row) => row.characterId));
      const incoming = action.payload
        .map(normalizeTrackerRow)
        .filter((row) => !existingCharacterIds.has(row.characterId));
      if (incoming.length === 0) return;

      state.initiativeTrackerRows.push(...incoming);
      state.battleInitialized = true;
      if (state.battleStarted) {
        markActiveTurnWithActions(state);
      }
    },
    removeInitiativeTrackerRow: (state, action: PayloadAction<string>) => {
      removeTrackerRowsById(state, [action.payload]);
    },
    removeInitiativeTrackerRows: (state, action: PayloadAction<string[]>) => {
      removeTrackerRowsById(state, action.payload);
    },
    /**
     * FR-combat-initiative-tracker — remove all rows for one or more groups.
     * Session participants group cannot be removed as a whole.
     */
    removeInitiativeTrackerGroups: (state, action: PayloadAction<string[]>) => {
      const groupIds = new Set(action.payload.filter((groupId) => groupId !== SESSION_PARTICIPANTS_GROUP_ID));
      if (groupIds.size === 0) return;

      const rowIds = state.initiativeTrackerRows.filter((row) => groupIds.has(row.groupId)).map((row) => row.id);
      removeTrackerRowsById(state, rowIds);
    },
    updateInitiativeTrackerRow: (
      state,
      action: PayloadAction<{ id: string; changes: Partial<Omit<InitiativeTrackerRow, "id">> }>,
    ) => {
      const row = state.initiativeTrackerRows.find((item) => item.id === action.payload.id);
      if (!row) return;
      const linkedConcentrations = captureLinkedConcentrations(state.initiativeTrackerRows);
      const previousHpSnapshot = {
        hitPoints: row.hitPoints,
        tempHitPoints: row.tempHitPoints,
        concentration: row.concentration ?? null,
      };
      const nextPlayerFieldVisibility = mergePlayerFieldVisibilityChange(
        row,
        action.payload.changes.playerFieldVisibility,
      );
      Object.assign(row, action.payload.changes);
      if (action.payload.changes.playerFieldVisibility || action.payload.changes.kind) {
        row.playerFieldVisibility = normalizePlayerFieldVisibility(nextPlayerFieldVisibility, row.kind, row.groupId);
      }
      if (
        action.payload.changes.hitPoints != null ||
        action.payload.changes.tempHitPoints != null ||
        action.payload.changes.deathSavesFailures != null ||
        action.payload.changes.maxHitPoints != null
      ) {
        applyConcentrationHpSideEffects(row, previousHpSnapshot, state.battleStarted);
      } else {
        clearConcentrationIfIncapacitated(row);
      }
      reconcileStateLinks(state.initiativeTrackerRows, linkedConcentrations);
      const normalized = applyPlayerRowVisibilityRules(row);
      row.visible = normalized.visible;
      row.playerFieldVisibility = normalized.playerFieldVisibility;
      if (state.battleStarted) {
        markActiveTurnWithActions(state);
      }
    },
    /**
     * FR-tracker-concentration (Linked States) — applies one state to several rows in a single update,
     * replacing the instance a row may already carry. A link whose source is gone is not kept.
     */
    applyTrackerState: (
      state,
      action: PayloadAction<
        {
          rowIds: string[];
          /** Rows losing this state in the same update, only when it is tied to the same concentration. */
          removeFromRowIds?: string[];
        } & (
          | { condition: InitiativeTrackerConditionEntry }
          | { customEffect: InitiativeTrackerCustomEffectEntry }
        )
      >,
    ) => {
      const { payload } = action;
      const rowIds = new Set(payload.rowIds);
      const removedRowIds = new Set(payload.removeFromRowIds);
      const { link: payloadLink } = "condition" in payload ? payload.condition : payload.customEffect;
      const hasSameLink = ({ link }: StateLinkFields) =>
        link?.kind === "concentration" &&
        payloadLink?.kind === "concentration" &&
        link.sourceRowId === payloadLink.sourceRowId &&
        link.concentrationId === payloadLink.concentrationId;
      const keepLink = <T extends StateLinkFields>(entry: T): T => {
        const { link } = entry;
        if (!link) return entry;
        const source = state.initiativeTrackerRows.find((item) => item.id === link.sourceRowId);
        return state.battleStarted && isLinkMaintained(link, source) ? entry : { ...entry, link: undefined };
      };
      const linkedConcentrations = captureLinkedConcentrations(state.initiativeTrackerRows);
      for (const row of state.initiativeTrackerRows) {
        if (!rowIds.has(row.id)) {
          if (!removedRowIds.has(row.id)) continue;
          if ("condition" in payload) {
            const { condition } = payload.condition;
            row.conditions = (row.conditions ?? []).filter((item) => item.condition !== condition || !hasSameLink(item));
          } else {
            const { effectId } = payload.customEffect;
            row.customEffects = (row.customEffects ?? []).filter(
              (item) => item.effectId !== effectId || !hasSameLink(item),
            );
          }
          continue;
        }
        if ("condition" in payload) {
          const entry = keepLink(payload.condition);
          row.conditions = [...(row.conditions ?? []).filter((item) => item.condition !== entry.condition), entry];
        } else {
          const entry = keepLink(payload.customEffect);
          row.customEffects = [...(row.customEffects ?? []).filter((item) => item.effectId !== entry.effectId), entry];
        }
      }
      reconcileStateLinks(state.initiativeTrackerRows, linkedConcentrations);
      if (state.battleStarted) {
        markActiveTurnWithActions(state);
      }
    },
    /**
     * FR-tracker-concentration (Linked States) — links or unlinks a state already on a row.
     * Unlinking ends neither the state nor the concentration.
     */
    setTrackerStateLink: (
      state,
      action: PayloadAction<{ rowId: string; state: TrackerStateRef; link: StateLink | null }>,
    ) => {
      if (!state.battleStarted) return;
      const { rowId, state: target, link } = action.payload;
      const row = state.initiativeTrackerRows.find((item) => item.id === rowId);
      const entry =
        target.kind === "condition"
          ? row?.conditions?.find((item) => item.condition === target.key)
          : row?.customEffects?.find((item) => item.effectId === target.key);
      if (!entry) return;

      if (link) {
        const source = state.initiativeTrackerRows.find((item) => item.id === link.sourceRowId);
        if (!isLinkMaintained(link, source)) return;
        entry.link = link;
      } else {
        delete entry.link;
      }
      markActiveTurnWithActions(state);
    },
    updateInitiativeTrackerRowsBulk: (
      state,
      action: PayloadAction<{
        ids: string[];
        changes: Omit<Partial<Omit<InitiativeTrackerRow, "id" | "playerDisplayName">>, "playerFieldVisibility"> & {
          playerFieldVisibility?: Partial<InitiativeTrackerPlayerFieldVisibility>;
        };
        playerDisplayName?: string;
      }>,
    ) => {
      const rowIds = new Set(action.payload.ids);
      if (rowIds.size === 0) return;

      const linkedConcentrations = captureLinkedConcentrations(state.initiativeTrackerRows);
      let changed = false;
      for (const row of state.initiativeTrackerRows) {
        if (!rowIds.has(row.id)) continue;
        const nextPlayerFieldVisibility = mergePlayerFieldVisibilityChange(
          row,
          action.payload.changes.playerFieldVisibility,
        );
        Object.assign(row, action.payload.changes);
        if (typeof action.payload.playerDisplayName === "string") {
          const trimmedDisplayName = action.payload.playerDisplayName.trim();
          if (trimmedDisplayName.length > 0) {
            row.playerDisplayName = trimmedDisplayName;
          }
        }
        if (action.payload.changes.playerFieldVisibility || action.payload.changes.kind) {
          row.playerFieldVisibility = normalizePlayerFieldVisibility(nextPlayerFieldVisibility, row.kind, row.groupId);
        }
        const normalized = applyPlayerRowVisibilityRules(row);
        row.visible = normalized.visible;
        row.playerFieldVisibility = normalized.playerFieldVisibility;
        changed = true;
      }
      reconcileStateLinks(state.initiativeTrackerRows, linkedConcentrations);

      if (changed && state.battleStarted) {
        markActiveTurnWithActions(state);
      }
    },
    /** FR-session-combat-navigation — état combat reçu du MJ (joueurs) : remplace sans toucher au turn-lock GM. */
    applyRemoteBattleState: (state, action: PayloadAction<BattleStateSnapshot>) => {
      const payload = action.payload;
      state.initiativeTrackerRows = (payload.initiativeTrackerRows ?? []).map(normalizeTrackerRow);
      state.battleInitialized = payload.battleInitialized ?? state.initiativeTrackerRows.length > 0;
      state.battleStarted = payload.battleStarted ?? false;
      state.activeTurnRowId = payload.activeTurnRowId ?? null;
      state.currentRound = payload.currentRound ?? 1;
      state.initBattleDraft = {
        ...state.initBattleDraft,
        allowPlayerInitiativeInput: payload.allowPlayerInitiativeInput ?? false,
      };
    },
    setLastConsultedSheetPath: (state, action: PayloadAction<string | null>) => {
      const path = toLocaleAgnosticPath(action.payload?.trim() ?? "");
      state.lastConsultedSheetPath = path.length > 0 ? path : null;
    },
    resetInitiativeTracker: (state) => {
      state.initiativeTrackerRows = [];
      state.battleInitialized = false;
      resetBattleTurnState(state);
    },
    startBattle: (state) => {
      if (state.initiativeTrackerRows.length === 0) return;
      state.battleStarted = true;
      state.currentRound = 1;
      state.turnsWithActions = [];
      const sorted = sortInitiativeTrackerRows(state.initiativeTrackerRows);
      state.activeTurnRowId = findFirstAliveRowId(sorted);
    },
    endBattle: (state) => {
      clearUntilCombatEndConditions(state);
      state.initBattleDraft = initialInitBattleDraft;
      state.initiativeTrackerRows = [];
      state.battleInitialized = false;
      resetBattleTurnState(state);
    },
    nextBattleTurn: (state) => {
      if (!state.battleStarted || state.initiativeTrackerRows.length === 0) return;

      const sorted = sortInitiativeTrackerRows(state.initiativeTrackerRows);
      // FR-tracker-vital-status — un personnage `dead` est ignoré ; tout passage qui traverse la fin du
      // tableau incrémente d'un cran l'horloge des conditions, peu importe combien de
      // morts ont été sautés sur le chemin.
      const next = findNextAliveTurn(sorted, state.activeTurnRowId);
      if (!next) {
        state.activeTurnRowId = null;
        return;
      }

      if (next.wrapped) {
        state.currentRound += 1;
        tickAllInitiativeTrackerConditions(state, -ROUND_DURATION_SECONDS);
      }
      state.activeTurnRowId = next.rowId;
    },
    previousBattleTurn: (state) => {
      if (!state.battleStarted || state.initiativeTrackerRows.length === 0) return;

      const sorted = sortInitiativeTrackerRows(state.initiativeTrackerRows);
      if (!canUndoBattleTurn(sorted, state.currentRound, state.activeTurnRowId, state.turnsWithActions)) {
        return;
      }

      const previous = findPreviousAliveTurn(sorted, state.activeTurnRowId, state.currentRound);
      if (!previous) return;

      if (previous.wrapped) {
        state.currentRound -= 1;
        tickAllInitiativeTrackerConditions(state, ROUND_DURATION_SECONDS);
      }
      state.activeTurnRowId = previous.rowId;
    },
    touchRemoteCharacterSheet: (state, action: PayloadAction<string>) => {
      if (!state.characterSheetRemoteVersions) {
        state.characterSheetRemoteVersions = {};
      }
      const id = action.payload.trim();
      if (!id) return;
      state.characterSheetRemoteVersions[id] = (state.characterSheetRemoteVersions[id] ?? 0) + 1;
    },
    /** FR-session-gm-guest-character — ajoute un personnage MJ dans le groupe participants session. */
    addGmGuestCharacterToSession: (state, action: PayloadAction<string>) => {
      const id = action.payload.trim();
      if (!id || (state.gmGuestCharacterIds ?? []).includes(id)) return;
      if (!state.gmGuestCharacterIds) state.gmGuestCharacterIds = [];
      state.gmGuestCharacterIds.push(id);
    },
    /** FR-session-gm-guest-character — retire un personnage MJ du groupe participants session. */
    removeGmGuestCharacterFromSession: (state, action: PayloadAction<string>) => {
      const id = action.payload.trim();
      if (!id) return;
      state.gmGuestCharacterIds = (state.gmGuestCharacterIds ?? []).filter((cid) => cid !== id);
    },
    /** FR-session-player-companion-combatants — cache dérivé des PNJ liés aux PJ du roster. */
    setSessionCompanionNpcs: (state, action: PayloadAction<NPC[]>) => {
      state.sessionCompanionNpcs = action.payload;
    },
    /** Met à jour un PNJ dérivé après édition de fiche (sidebar MJ, lobby). */
    upsertSessionCompanionNpc: (state, action: PayloadAction<NPC>) => {
      const npc = action.payload;
      const id = npc._id?.trim();
      if (!id) return;
      const list = state.sessionCompanionNpcs ?? [];
      const index = list.findIndex((item) => item._id === id);
      if (index === -1) {
        state.sessionCompanionNpcs = [...list, npc];
        return;
      }
      const next = [...list];
      next[index] = npc;
      state.sessionCompanionNpcs = next;
    },
    /** FR-session-lobby-modal — ouvre la modale lobby session. */
    openSessionLobby: (state) => {
      state.sessionLobbyOpen = true;
    },
    /** FR-session-lobby-modal — ferme la modale lobby session. */
    closeSessionLobby: (state) => {
      state.sessionLobbyOpen = false;
    },
    /** FR-tracker-custom-effects — remplace le catalogue session d'effets custom. */
    setCustomEffectCatalog: (state, action: PayloadAction<TrackerCustomEffectDefinition[]>) => {
      state.customEffectCatalog = normalizeCustomEffectCatalog(action.payload);
    },
  },
});

export const {
  setCurrentSession,
  clearCurrentSession,
  setLastLeftSessionCode,
  setSessionStatus,
  setSessionExpiresAt,
  setSessionParticipants,
  removeSessionParticipantByUserId,
  setSessionTokensByUser,
  setSessionInitBattleDraft,
  resetSessionInitBattleDraft,
  setInitiativeTrackerRows,
  appendInitiativeTrackerRows,
  removeInitiativeTrackerRow,
  removeInitiativeTrackerRows,
  removeInitiativeTrackerGroups,
  updateInitiativeTrackerRow,
  updateInitiativeTrackerRowsBulk,
  applyTrackerState,
  setTrackerStateLink,
  resetInitiativeTracker,
  startBattle,
  endBattle,
  nextBattleTurn,
  previousBattleTurn,
  touchRemoteCharacterSheet,
  applyRemoteBattleState,
  setLastConsultedSheetPath,
  mergeSessionParticipantDisplayNames,
  pruneSessionParticipantDisplayNames,
  addGmGuestCharacterToSession,
  removeGmGuestCharacterFromSession,
  setSessionCompanionNpcs,
  upsertSessionCompanionNpc,
  openSessionLobby,
  closeSessionLobby,
  setCustomEffectCatalog,
} = sessionSlice.actions;

export const selectCurrentSession = (state: RootState) => state.session;
export const selectIsInSession = (state: RootState) => state.session.isInSession;
/** FR-session-lobby-wheel-deposit — features de session débloquées uniquement après lancement (wheels + MJ). */
export const selectIsSessionLaunched = (state: RootState) =>
  state.session.isInSession && state.session.status === "launched";
export const selectSessionCode = (state: RootState) => state.session.code;
export const selectSessionCampaignId = (state: RootState) => state.session.campaignId;
export const selectSessionStatus = (state: RootState) => state.session.status;
export const selectSessionExpiresAt = (state: RootState) => state.session.expiresAt;
export const selectSessionParticipants = (state: RootState) => state.session.participants;
export const selectSessionParticipantDisplayNames = (state: RootState) => state.session.participantDisplayNames ?? {};
export const selectSessionInitBattleDraft = (state: RootState) => state.session.initBattleDraft;
export const selectInitiativeTrackerRows = (state: RootState) => state.session.initiativeTrackerRows;
export const selectBattleInitialized = (state: RootState) => state.session.battleInitialized;
export const selectBattleStarted = (state: RootState) => state.session.battleStarted;
export const selectActiveTurnRowId = (state: RootState) => state.session.activeTurnRowId;
export const selectCurrentRound = (state: RootState) => state.session.currentRound;
export const selectTurnsWithActions = (state: RootState) => state.session.turnsWithActions ?? [];
export const selectCurrentTurnHasActions = (state: RootState) => {
  const { currentRound, activeTurnRowId, battleStarted, turnsWithActions } = state.session;
  if (!battleStarted || !activeTurnRowId) return false;
  return (turnsWithActions ?? []).includes(buildBattleTurnKey(currentRound, activeTurnRowId));
};

export const selectCurrentUserParticipant = (state: RootState, userId: string) =>
  state.session.participants.find((participant: SessionParticipant) => participant.userId === userId) || null;

export const selectSessionTokensByUser = (state: RootState) => state.session.tokensByUser;
export const selectCharacterSheetRemoteVersions = (state: RootState) =>
  state.session.characterSheetRemoteVersions ?? {};
export const selectGmGuestCharacterIds = (state: RootState) => state.session.gmGuestCharacterIds ?? [];
export const selectSessionCompanionNpcs = (state: RootState) => state.session.sessionCompanionNpcs ?? [];

export const selectLastLeftSessionCode = (state: RootState) => state.session.lastLeftSessionCode ?? null;
/** Locale-agnostic (legacy persisted values may still carry `/fr/...`). FR-session-combat-navigation */
export const selectLastConsultedSheetPath = (state: RootState) => {
  const path = state.session.lastConsultedSheetPath;
  return path ? toLocaleAgnosticPath(path) : null;
};

export const selectSessionLobbyOpen = (state: RootState) => state.session.sessionLobbyOpen ?? false;
export const selectCustomEffectCatalog = (state: RootState) => state.session.customEffectCatalog ?? [];

const selectInitiativeTrackerRowsState = (state: RootState) => state.session.initiativeTrackerRows;
const selectBattleInitializedState = (state: RootState) => state.session.battleInitialized;
const selectBattleStartedState = (state: RootState) => state.session.battleStarted;
const selectActiveTurnRowIdState = (state: RootState) => state.session.activeTurnRowId;
const selectCurrentRoundState = (state: RootState) => state.session.currentRound;
const selectAllowPlayerInitiativeInputState = (state: RootState) =>
  state.session.initBattleDraft.allowPlayerInitiativeInput ?? false;

/** Mémoïsé : évite un nouvel objet à chaque dispatch Redux non lié au combat. */
export const selectBattleStateSnapshot = createSelector(
  [
    selectInitiativeTrackerRowsState,
    selectBattleInitializedState,
    selectBattleStartedState,
    selectActiveTurnRowIdState,
    selectCurrentRoundState,
    selectAllowPlayerInitiativeInputState,
  ],
  (
    initiativeTrackerRows,
    battleInitialized,
    battleStarted,
    activeTurnRowId,
    currentRound,
    allowPlayerInitiativeInput,
  ): BattleStateSnapshot => ({
    initiativeTrackerRows,
    battleInitialized,
    battleStarted,
    activeTurnRowId,
    currentRound,
    allowPlayerInitiativeInput,
  }),
);

export default sessionSlice.reducer;
