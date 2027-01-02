import type { InitiativeTrackerRow, TrackerConcentration } from "@/store/slices/sessionSlice";

/**
 * @see FR-tracker-concentration (Linked States) — GM-side link from a state to the combatant causing it.
 * `combatant`: lasts while the source is up. `concentration`: also depends on that concentration.
 */
export type StateLink =
  | { kind: "combatant"; sourceRowId: string }
  | { kind: "concentration"; sourceRowId: string; concentrationId?: string };

/** Names shown in the badge help. In player snapshots it replaces the link, so players never propagate. */
export interface StateSource {
  sourceName: string;
  spellName?: string;
  /** Given with the spell, so that a player finds the states of their own concentration. */
  concentrationId?: string;
}

export interface StateLinkFields {
  link?: StateLink;
  source?: StateSource;
}

/** Identifies one state instance on a row. */
export type TrackerStateRef = { kind: "condition"; key: string } | { kind: "customEffect"; key: string };

/** A combatant able to cause a state. */
export interface StateSourceOption {
  rowId: string;
  name: string;
  concentration: TrackerConcentration | null;
}

const readText = (value: unknown): string => (typeof value === "string" ? value.trim() : "");

export function buildCombatantLink(sourceRowId: string): StateLink {
  return { kind: "combatant", sourceRowId };
}

export function buildConcentrationLink(sourceRowId: string, concentration: Pick<TrackerConcentration, "id">): StateLink {
  return {
    kind: "concentration",
    sourceRowId,
    ...(concentration.id ? { concentrationId: concentration.id } : {}),
  };
}

function normalizeStateLink(value: unknown): StateLink | null {
  if (!value || typeof value !== "object") return null;
  const { kind, sourceRowId, concentrationId } = value as Record<string, unknown>;
  const rowId = readText(sourceRowId);
  if (!rowId) return null;
  if (kind === "combatant") return buildCombatantLink(rowId);
  if (kind === "concentration") return buildConcentrationLink(rowId, { id: readText(concentrationId) });
  return null;
}

export function normalizeStateLinkFields(value: unknown): StateLinkFields {
  if (!value || typeof value !== "object") return {};
  const candidate = value as StateLinkFields;
  const link = normalizeStateLink(candidate.link);
  const sourceName = readText(candidate.source?.sourceName);
  const spellName = readText(candidate.source?.spellName);
  const concentrationId = readText(candidate.source?.concentrationId);
  return {
    ...(link ? { link } : {}),
    ...(sourceName
      ? {
          source: {
            sourceName,
            ...(spellName ? { spellName } : {}),
            ...(concentrationId ? { concentrationId } : {}),
          },
        }
      : {}),
  };
}

/** Unconscious and dead combatants are exactly those at 0 HP (FR-tracker-vital-status). */
export function canSourceStates(row: Pick<InitiativeTrackerRow, "hitPoints">): boolean {
  return row.hitPoints > 0;
}

export function isLinkMaintained(
  link: StateLink,
  source: Pick<InitiativeTrackerRow, "id" | "hitPoints" | "concentration"> | undefined,
): boolean {
  if (!source || source.id !== link.sourceRowId || !canSourceStates(source)) return false;
  if (link.kind === "combatant") return true;
  return Boolean(source.concentration && source.concentration.id === link.concentrationId);
}

/** Names of the source of a state: resolved from the combatants for the GM, from the snapshot for players. */
export function resolveStateSource(entry: StateLinkFields, sources: StateSourceOption[]): StateSource | null {
  const { link } = entry;
  if (!link) return entry.source ?? null;
  const source = sources.find((candidate) => candidate.rowId === link.sourceRowId);
  if (!source) return null;
  return {
    sourceName: source.name,
    ...(link.kind === "concentration" && source.concentration
      ? {
          spellName: source.concentration.spellName,
          ...(link.concentrationId ? { concentrationId: link.concentrationId } : {}),
        }
      : {}),
  };
}

type LinkedConcentrations = Map<string, string | undefined>;

/** Concentrations maintaining at least one state, by source row. Capture them before mutating the rows. */
export function captureLinkedConcentrations(rows: InitiativeTrackerRow[]): LinkedConcentrations {
  const concentrations: LinkedConcentrations = new Map();
  for (const row of rows) {
    for (const { link } of [...(row.conditions ?? []), ...(row.customEffects ?? [])]) {
      if (link?.kind === "concentration") concentrations.set(link.sourceRowId, link.concentrationId);
    }
  }
  return concentrations;
}

/**
 * FR-tracker-concentration (Linked States) — propagates in both directions after a mutation of `rows`:
 * states whose source is gone are removed, then a concentration that lost its last linked state ends.
 * One pass is enough: a concentration ended by the second step has no linked state left.
 */
export function reconcileStateLinks(rows: InitiativeTrackerRow[], before: LinkedConcentrations): void {
  const rowsById = new Map(rows.map((row) => [row.id, row]));
  const isMaintained = ({ link }: StateLinkFields) => !link || isLinkMaintained(link, rowsById.get(link.sourceRowId));

  for (const row of rows) {
    if (row.conditions?.some((entry) => !isMaintained(entry))) {
      row.conditions = row.conditions.filter(isMaintained);
    }
    if (row.customEffects?.some((entry) => !isMaintained(entry))) {
      row.customEffects = row.customEffects.filter(isMaintained);
    }
  }

  const after = captureLinkedConcentrations(rows);
  before.forEach((concentrationId, sourceRowId) => {
    if (after.has(sourceRowId)) return;
    const source = rowsById.get(sourceRowId);
    if (!source?.concentration || source.concentration.id !== concentrationId) return;
    source.concentration = null;
    source.pendingConcentrationCheck = null;
  });
}
