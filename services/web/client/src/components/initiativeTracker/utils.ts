import type { Character, Player } from "@/types/character";
import type { BattleStateSnapshot, InitiativeTrackerRow } from "@/store/slices/sessionSlice";
import { isPlayer } from "@/utils/global.utils";
import { SESSION_PARTICIPANTS_GROUP_ID } from "@/components/initiativeTracker/constants";
import {
  canSourceStates,
  resolveStateSource,
  type StateLinkFields,
  type StateSourceOption,
} from "@/components/initiativeTracker/stateLinks";

/**
 * FR-tracker-vital-status — seuil d'\u00e9checs aux jets de mort \u00e0 partir duquel un PJ \u00e0 0 PV est consid\u00e9r\u00e9 mort.
 */
export const DEATH_SAVES_FAILURE_THRESHOLD = 3;

export type InitiativeTrackerRowStatus = "alive" | "unconscious" | "dead";

export function trackerHpFromCharacter(
  character: Character,
): Pick<InitiativeTrackerRow, "hitPoints" | "maxHitPoints" | "tempHitPoints"> {
  const stats = character.stats;
  return {
    hitPoints: Number.isFinite(stats?.currentHitPoints)
      ? Number(stats.currentHitPoints)
      : Number(stats?.maxHitPoints ?? 0),
    maxHitPoints: Number.isFinite(stats?.maxHitPoints) ? Number(stats.maxHitPoints) : 0,
    tempHitPoints: Number.isFinite(stats?.tempHitPoints) ? Number(stats.tempHitPoints) : 0,
  };
}

/**
 * FR-tracker-vital-status — calcule l'\u00e9tat vital d'une ligne tracker \u00e0 partir des PV et des death saves miroir\u00e9s.
 * - NPC \u00e0 0 PV \u2192 dead.
 * - PJ \u00e0 0 PV avec failures >= 3 \u2192 dead.
 * - PJ \u00e0 0 PV avec failures < 3 \u2192 unconscious.
 * - Tout le reste \u2192 alive.
 */
export function getInitiativeTrackerRowStatus(
  row: Pick<InitiativeTrackerRow, "hitPoints" | "kind" | "deathSavesFailures">,
): InitiativeTrackerRowStatus {
  const hp = Number.isFinite(row.hitPoints) ? Number(row.hitPoints) : 0;
  if (hp > 0) return "alive";

  if (row.kind === "player") {
    const failures = Number.isFinite(row.deathSavesFailures) ? Number(row.deathSavesFailures) : 0;
    return failures >= DEATH_SAVES_FAILURE_THRESHOLD ? "dead" : "unconscious";
  }

  return "dead";
}

/**
 * FR-tracker-vital-status — extrait `deathSavesFailures` d'un personnage si c'est un PJ, sinon retourne `0`.
 * Sert au seed initial et aux refresh post HP/remote sync.
 */
export function trackerDeathSavesFailuresFromCharacter(character: Character): number {
  if (!isPlayer(character)) return 0;
  const failures = (character as Player).deathSaves?.failures;
  return Number.isFinite(failures) ? Math.max(0, Math.floor(Number(failures))) : 0;
}

/**
 * FR-tracker-vital-status — d\u00e9termine le `kind` d'une ligne tracker pour un personnage charg\u00e9.
 */
export function trackerKindFromCharacter(character: Character): InitiativeTrackerRow["kind"] {
  return isPlayer(character) ? "player" : "npc";
}

/**
 * FR-tracker-vital-status — calcule l'ensemble des champs miroir pertinents pour le statut vital d'une ligne tracker
 * (HP + d\u00e9rivation mort/inconscient). Utilis\u00e9 apr\u00e8s un refetch personnage (HP dialog ou WS sync).
 */
export function trackerStatusFieldsFromCharacter(
  character: Character,
): Pick<InitiativeTrackerRow, "hitPoints" | "maxHitPoints" | "tempHitPoints" | "kind" | "deathSavesFailures"> {
  return {
    ...trackerHpFromCharacter(character),
    kind: trackerKindFromCharacter(character),
    deathSavesFailures: trackerDeathSavesFailuresFromCharacter(character),
  };
}

/**
 * FR-session-combat-sync — miroir complet des champs de fiche affichés dans le tracker.
 * Utilisé lors d'un refresh temps réel de fiche pour resynchroniser toutes les lignes concernées.
 */
/** FR-combat-initiative-tracker — bonus d'initiative fiche (`stats.initiative`). */
export function resolveInitiativeModifierFromStats(
  stats?: { initiative?: number | null } | null,
): number {
  return Number.isFinite(stats?.initiative) ? Number(stats?.initiative) : 0;
}

export function resolveInitiativeModifier(modifier?: number | null): number {
  return Number.isFinite(modifier) ? Number(modifier) : 0;
}

/** Editable field shows the roll; Redux stores the total. */
export function initiativeRollFromTotal(
  total: number,
  modifier?: number | null,
): number {
  const safeTotal = Number.isFinite(total) ? Number(total) : 0;
  return safeTotal - resolveInitiativeModifier(modifier);
}

export function initiativeTotalFromRoll(
  roll: number,
  modifier?: number | null,
): number {
  const safeRoll = Number.isFinite(roll) ? Number(roll) : 0;
  return safeRoll + resolveInitiativeModifier(modifier);
}

/**
 * FR-combat-initiative-tracker — live preview `roll + modifier = total` (bonus added automatically).
 * Returns null when no roll is entered (empty text or `0`, the "missing initiative" sentinel).
 */
export function formatInitiativeTotalPreview(
  roll: number | null,
  modifier?: number | null,
): string | null {
  if (roll == null || !Number.isFinite(roll) || roll === 0) return null;
  const mod = resolveInitiativeModifier(modifier);
  const operator = mod < 0 ? "−" : "+";
  return `${roll} ${operator} ${Math.abs(mod)} = ${initiativeTotalFromRoll(roll, mod)}`;
}

export function trackerMirrorFieldsFromCharacter(
  character: Character,
): Pick<
  InitiativeTrackerRow,
  | "firstname"
  | "lastname"
  | "surname"
  | "avatar"
  | "armorClass"
  | "initiativeModifier"
  | "hitPoints"
  | "maxHitPoints"
  | "tempHitPoints"
  | "kind"
  | "deathSavesFailures"
> {
  return {
    firstname: character.firstname ?? "",
    lastname: character.lastname ?? "",
    surname: character.surname ?? "",
    avatar: character.avatar ?? "",
    armorClass: Number.isFinite(character.stats?.armorClass) ? Number(character.stats.armorClass) : 0,
    initiativeModifier: resolveInitiativeModifierFromStats(character.stats),
    ...trackerStatusFieldsFromCharacter(character),
  };
}

export function characterName(firstname: string, lastname: string, surname: string): string {
  const fullName = `${firstname ?? ""} ${lastname ?? ""}`.trim();
  return fullName || surname || "-";
}

/** FR-combat-initiative-tracker — max visible characters of a tracker name / group label. */
export const TRACKER_LABEL_MAX_CHARS = 20;

/**
 * FR-combat-initiative-tracker — cuts a tracker label after `max` characters and appends `…`.
 * Counts code points so emoji and accents are never split.
 */
export function truncateTrackerLabel(value: string | null | undefined, max = TRACKER_LABEL_MAX_CHARS): string {
  const text = (value ?? "").trim();
  const chars = Array.from(text);
  if (max <= 0 || chars.length <= max) return text;
  return `${chars.slice(0, max).join("").trimEnd()}…`;
}

export function clampConditionIndex(index: number, length: number) {
  if (length === 0) return -1;
  return Math.max(0, Math.min(index, length - 1));
}

export function sortInitiativeTrackerRows(rows: InitiativeTrackerRow[]): InitiativeTrackerRow[] {
  return [...rows].sort((a, b) => b.initiative - a.initiative || a.groupLabel.localeCompare(b.groupLabel));
}

export function buildBattleTurnKey(round: number, rowId: string) {
  return `${round}:${rowId}`;
}

export function getPreviousBattleTurn(
  sortedRows: InitiativeTrackerRow[],
  currentRound: number,
  activeTurnRowId: string | null,
): { round: number; rowId: string } | null {
  if (!activeTurnRowId || sortedRows.length === 0) return null;

  const currentIndex = sortedRows.findIndex((row) => row.id === activeTurnRowId);
  const safeIndex = currentIndex >= 0 ? currentIndex : 0;

  if (safeIndex <= 0) {
    if (currentRound <= 1) return null;
    const rowId = sortedRows[sortedRows.length - 1]?.id;
    if (!rowId) return null;
    return { round: currentRound - 1, rowId };
  }

  const rowId = sortedRows[safeIndex - 1]?.id;
  if (!rowId) return null;
  return { round: currentRound, rowId };
}

export function isBattleTurnLocked(turnKey: string, turnsWithActions: string[]) {
  return turnsWithActions.includes(turnKey);
}

export function canUndoBattleTurn(
  sortedRows: InitiativeTrackerRow[],
  currentRound: number,
  activeTurnRowId: string | null,
  turnsWithActions: string[],
): boolean {
  const previousTurn = getPreviousBattleTurn(sortedRows, currentRound, activeTurnRowId);
  if (!previousTurn || !activeTurnRowId) return false;

  const currentKey = buildBattleTurnKey(currentRound, activeTurnRowId);

  if (isBattleTurnLocked(currentKey, turnsWithActions)) return false;

  return true;
}

/** FR-session-combat-navigation — groupe virtuel des joueurs connectés à la session. */
export function isSessionParticipantTrackerRow(
  row: Pick<InitiativeTrackerRow, 'groupId'>,
): boolean {
  return row.groupId === SESSION_PARTICIPANTS_GROUP_ID;
}

/** FR-session-combat-navigation — lignes visibles pour la vue joueur (participants session toujours inclus). */
export function filterRowsForPlayerView(rows: InitiativeTrackerRow[]): InitiativeTrackerRow[] {
  return rows.filter((row) => row.visible || isSessionParticipantTrackerRow(row));
}

/** FR-session-combat-navigation / FR-session-combat-sync — retire du snapshot temps réel les données que les joueurs ne peuvent pas voir. */
export function sanitizeInitiativeTrackerRowForPlayer(row: InitiativeTrackerRow): InitiativeTrackerRow {
  const fieldVis = row.playerFieldVisibility;
  return {
    ...row,
    firstname: fieldVis.name ? row.firstname : "",
    lastname: fieldVis.name ? row.lastname : "",
    surname: fieldVis.name ? row.surname : "",
    initiative: fieldVis.initiative ? row.initiative : 0,
    // Quand lifeStatus est visible mais pas les HP, on transmet un HP signé
    // (≤ 0 si mort/inconscient, 1 sinon) sans révéler la valeur exacte.
    hitPoints: fieldVis.hitPoints
      ? row.hitPoints
      : fieldVis.lifeStatus
        ? Math.min(row.hitPoints, 1)
        : 1,
    maxHitPoints: fieldVis.hitPoints ? row.maxHitPoints : 0,
    tempHitPoints: fieldVis.hitPoints ? row.tempHitPoints : 0,
    armorClass: fieldVis.armorClass ? row.armorClass : 0,
    conditions: fieldVis.conditions ? row.conditions : [],
    customEffects: fieldVis.conditions ? row.customEffects ?? [] : [],
    concentration: fieldVis.concentration ? row.concentration ?? null : null,
    pendingConcentrationCheck: fieldVis.concentration ? row.pendingConcentrationCheck ?? null : null,
    groupLabel: fieldVis.groupLabel ? row.groupLabel : "",
    deathSavesFailures: fieldVis.hitPoints
      ? row.deathSavesFailures
      : fieldVis.lifeStatus
        ? row.deathSavesFailures
        : 0,
  };
}

/** FR-tracker-concentration (Linked States) — combatants able to cause a state. */
export function listStateSources(rows: InitiativeTrackerRow[]): StateSourceOption[] {
  return rows.filter(canSourceStates).map((row) => ({
    rowId: row.id,
    name: characterName(row.firstname, row.lastname, row.surname),
    concentration: row.concentration ?? null,
  }));
}

/** Sources players are allowed to know, with the name they read and the spell only when it is disclosed. */
function listPlayerVisibleSources(visibleRows: InitiativeTrackerRow[]): StateSourceOption[] {
  return visibleRows
    .filter((row) => row.playerFieldVisibility.name)
    .map((row) => ({
      rowId: row.id,
      name: resolvePlayerTrackerDisplayName(row) ?? "",
      concentration: row.playerFieldVisibility.concentration ? row.concentration ?? null : null,
    }));
}

/** Replaces the link by display-only names, or drops it when the source is not disclosed to players. */
function toPlayerStateEntry<T extends StateLinkFields>(entry: T, sources: StateSourceOption[]): T {
  if (!entry.link) return entry;
  const source = resolveStateSource(entry, sources);
  const playerEntry = { ...entry };
  delete playerEntry.link;
  if (source) playerEntry.source = source;
  return playerEntry;
}

export function sanitizeBattleStateSnapshotForPlayers(snapshot: BattleStateSnapshot): BattleStateSnapshot {
  const visibleRows = filterRowsForPlayerView(sortInitiativeTrackerRows(snapshot.initiativeTrackerRows));
  const sources = listPlayerVisibleSources(visibleRows);
  const initiativeTrackerRows = visibleRows.map((row) => {
    const sanitized = sanitizeInitiativeTrackerRowForPlayer(row);
    return {
      ...sanitized,
      conditions: (sanitized.conditions ?? []).map((entry) => toPlayerStateEntry(entry, sources)),
      customEffects: (sanitized.customEffects ?? []).map((entry) => toPlayerStateEntry(entry, sources)),
    };
  });
  const activeTurnVisible = snapshot.activeTurnRowId
    ? initiativeTrackerRows.some((row) => row.id === snapshot.activeTurnRowId)
    : false;

  return {
    ...snapshot,
    initiativeTrackerRows,
    activeTurnRowId: activeTurnVisible ? snapshot.activeTurnRowId : null,
  };
}

/** FR-session-combat-navigation — alias par défaut = nom réel du personnage sur la ligne tracker. */
export function defaultPlayerDisplayNameForRow(
  row: Pick<InitiativeTrackerRow, "firstname" | "lastname" | "surname">,
): string {
  return characterName(row.firstname, row.lastname, row.surname);
}

/** FR-session-combat-navigation — valeur persistée à l'enregistrement (vide → nom réel). */
export function resolvePlayerDisplayNameForSave(raw: string, gmName: string): string {
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : gmName;
}

/** FR-session-combat-navigation — sous-titre MJ lorsque l'alias joueur diffère du nom réel. */
export function shouldShowGmPlayerAliasSubtitle(gmName: string, playerDisplayName: string): boolean {
  const alias = playerDisplayName.trim();
  return alias.length > 0 && alias !== gmName.trim();
}

/** FR-session-combat-navigation / FR-frontend-design — nom affiché côté joueur selon visibilité et override MJ. */
export function resolvePlayerTrackerDisplayName(
  row: Pick<InitiativeTrackerRow, 'firstname' | 'lastname' | 'surname' | 'playerDisplayName' | 'playerFieldVisibility'>,
): string | null {
  const realName = characterName(row.firstname, row.lastname, row.surname);
  const displayName = row.playerDisplayName?.trim();

  if (row.playerFieldVisibility.name) {
    return displayName.length > 0 ? displayName : realName;
  }

  return displayName.length > 0 ? displayName : null;
}

/**
 * FR-combat-initiative-tracker — pre-combat guidance. Rows are seeded with
 * `initiative = modifier` (roll 0), which no die can produce, so it means "not entered".
 */
export function isInitiativeMissing(row: Pick<InitiativeTrackerRow, "initiative" | "initiativeModifier">): boolean {
  return row.initiative === resolveInitiativeModifier(row.initiativeModifier);
}

export function countMissingInitiatives(
  rows: Pick<InitiativeTrackerRow, "initiative" | "initiativeModifier">[],
): number {
  return rows.filter(isInitiativeMissing).length;
}

export type RemovableTrackerGroup = {
  value: string;
  label: string;
  memberCount: number;
};

/** FR-combat-initiative-tracker — groups that can be removed as a whole (never session participants). */
export function getRemovableTrackerGroups(
  rows: Pick<InitiativeTrackerRow, "groupId" | "groupLabel">[],
): RemovableTrackerGroup[] {
  const byId = new Map<string, RemovableTrackerGroup>();
  for (const row of rows) {
    if (row.groupId === SESSION_PARTICIPANTS_GROUP_ID) continue;
    const existing = byId.get(row.groupId);
    if (existing) {
      existing.memberCount += 1;
      continue;
    }
    byId.set(row.groupId, { value: row.groupId, label: row.groupLabel || row.groupId, memberCount: 1 });
  }
  return Array.from(byId.values()).sort((a, b) => a.label.localeCompare(b.label));
}

/** Removing a group is offered only when at least one opposing group would remain. */
export function canRemoveTrackerGroup(rows: Pick<InitiativeTrackerRow, "groupId" | "groupLabel">[]): boolean {
  return getRemovableTrackerGroups(rows).length >= 2;
}

/** FR-combat-initiative-tracker — "add combatants" is offered only if someone is left to add. */
export function hasAddableCombatants(
  candidateCharacterIds: Iterable<string>,
  rows: Pick<InitiativeTrackerRow, "characterId">[],
): boolean {
  const inRoster = new Set(rows.map((row) => row.characterId));
  for (const id of candidateCharacterIds) {
    if (id && !inRoster.has(id)) return true;
  }
  return false;
}

/** Marks editable initiative inputs so the table can freeze row order while one is focused. */
export const INITIATIVE_INPUT_ATTRIBUTE = "data-initiative-input";

export function isInitiativeInputTarget(target: EventTarget | null): boolean {
  return (target as Element | null)?.hasAttribute?.(INITIATIVE_INPUT_ATTRIBUTE) ?? false;
}

/** Keeps the captured display order; rows added meanwhile go last, removed rows are dropped. */
export function orderRowsByFrozenIds<T extends { id: string }>(rows: T[], frozenIds: string[]): T[] {
  const byId = new Map(rows.map((row) => [row.id, row]));
  const frozen = frozenIds.flatMap((id) => {
    const row = byId.get(id);
    return row ? [row] : [];
  });
  const known = new Set(frozenIds);
  return [...frozen, ...rows.filter((row) => !known.has(row.id))];
}

/**
 * FR-combat-initiative-tracker — keyboard entry: the initiative field to focus on `Tab` / `Shift+Tab`,
 * or `null` to keep the native focus order (first / last field, unknown field).
 */
export function findAdjacentInitiativeInput<T>(inputs: T[], current: T, backwards: boolean): T | null {
  const index = inputs.indexOf(current);
  if (index === -1) return null;
  return inputs[backwards ? index - 1 : index + 1] ?? null;
}

/** Editable initiative fields of a container in DOM order, ignoring the ones hidden by the responsive layout. */
export function getVisibleInitiativeInputs(container: ParentNode): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(`[${INITIATIVE_INPUT_ATTRIBUTE}]`)).filter(
    (input) => !input.hasAttribute("disabled") && input.getClientRects().length > 0,
  );
}

/** Elements of a row that keep their own action: a row click on them never toggles the selection. */
const ROW_INTERACTIVE_SELECTOR =
  'button, a, input, textarea, select, label, [role="button"], [role="checkbox"], [role="combobox"], [role="menuitem"], [contenteditable="true"]';

/**
 * FR-tracker-bulk-actions — true when a click on `target` should toggle the row selection:
 * the target is inside the row (not a portal such as a dialog opened from it) and not one of its controls.
 */
export function isRowSelectionClickTarget(
  target: EventTarget | null,
  row: { contains: (node: Node | null) => boolean },
): boolean {
  const element = target as Partial<Pick<Element, "closest">> | null;
  if (!element || typeof element.closest !== "function" || !row.contains(target as Node)) return false;
  const interactive = element.closest(ROW_INTERACTIVE_SELECTOR);
  return interactive == null || !row.contains(interactive);
}

/**
 * FR-combat-initiative-tracker — scroll offset that puts the active row second in the rows area:
 * the previous row's top, or 0 when the active row is first (or unknown).
 */
export function getActiveTurnScrollTop(rowTops: number[], activeIndex: number): number {
  if (activeIndex <= 0 || activeIndex >= rowTops.length) return 0;
  return Math.max(0, rowTops[activeIndex - 1] - rowTops[0]);
}
