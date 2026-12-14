import type { Player } from "@/types/character";
import { cloneJson, getPath, isPlainObject, jsonEquals, setPath, type JsonObject } from "@/lib/rulesetEngine/paths";
import { withoutBuilderSpellKeys } from "@/lib/characterBuilder/builderDraft";

/**
 * Gains of a level-up: the difference between the sheet projected for the stored builder answers (`before`, level n)
 * and the sheet projected with the draft (`after`, level n+1), added to the current sheet. The projection is never
 * written as absolute values: what the player edited by hand is kept and flagged.
 *
 * @see FR-character-level-up-draft — Applying
 */

export type LevelUpList =
  | "class"
  | "abilities"
  | "actions"
  | "spells"
  | "languages"
  | "armors"
  | "weapons"
  | "tools"
  | "senses"
  | "resistances"
  | "immunities";

export type LevelUpChange =
  /** A value written on the sheet (« before → after »). */
  | { kind: "set"; path: string; from: unknown; to: unknown }
  /** A value the level changes but the player edited by hand: kept, flagged in the preview. */
  | { kind: "kept"; path: string; current: unknown; suggested: unknown }
  /** An entry appended to a list. */
  | { kind: "add"; list: LevelUpList; name: string }
  /** An entry of the level already on the sheet (same name): skipped, flagged in the preview. */
  | { kind: "duplicate"; list: LevelUpList; name: string };

export type LevelUpGains = {
  changes: LevelUpChange[];
  /** Top-level sheet fields to save (whole objects, as the sheet update expects them). */
  sheet: Partial<Player>;
};

/** Values the level replaces (proficiency bonus, scores…): written only when the sheet still holds the expected one. */
const REPLACED_PATHS = [
  "stats.proficiencyBonus",
  "stats.passivePerception",
  "stats.armorClass",
  "stats.initiative",
  "stats.size",
  ...["strength", "dexterity", "constitution", "intelligence", "wisdom", "charisma"].flatMap((ability) => [
    `stats.abilityScores.${ability}`,
    `stats.masteriesAbility.${ability}`,
  ]),
  ...["walk", "climb", "swim", "fly", "burrow"].map((speed) => `stats.speed.${speed}`),
];

/** Labelled lists: new labels are appended, never twice. */
const LABEL_LISTS: { path: string; list: LevelUpList }[] = [
  { path: "stats.languages", list: "languages" },
  { path: "stats.armors", list: "armors" },
  { path: "stats.weapons", list: "weapons" },
  { path: "stats.tools", list: "tools" },
  { path: "affinities.resistances", list: "resistances" },
  { path: "affinities.immunities", list: "immunities" },
];

/** Lists of named objects: new names are appended, an entry the level changes is replaced only if untouched. */
const NAMED_LISTS: { path: string; list: LevelUpList }[] = [
  { path: "abilities", list: "abilities" },
  { path: "actions", list: "actions" },
  { path: "stats.senses", list: "senses" },
];

const SHEET_KEYS = ["stats", "class", "abilities", "actions", "spellcasting", "affinities"] as const;

const normalize = (value: unknown) => String(value ?? "").trim().toLowerCase();
const asArray = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const nameOf = (item: unknown) => (isPlainObject(item) ? String(item.name ?? "") : String(item ?? ""));
const sameName = (a: unknown, b: unknown) => normalize(nameOf(a)) === normalize(nameOf(b));
const toNumber = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? value : Number(value) || 0);

/** Writes `after` at `path` when the current value is the one expected before the level, otherwise keeps it. */
function replaceValue(
  next: JsonObject,
  current: unknown,
  path: string,
  before: unknown,
  after: unknown,
  changes: LevelUpChange[],
  changePath = path,
) {
  if (after === undefined || jsonEquals(before, after)) return;
  if (current === undefined || current === null || jsonEquals(current, before)) {
    setPath(next, path, cloneJson(after));
    changes.push({ kind: "set", path: changePath, from: current ?? before, to: after });
  } else {
    changes.push({ kind: "kept", path: changePath, current, suggested: after });
  }
}

function applyClasses(next: JsonObject, before: JsonObject, after: JsonObject, changes: LevelUpChange[]) {
  const classes = asArray(next.class) as JsonObject[];
  const beforeClasses = asArray(before.class);
  for (const gained of asArray(after.class) as JsonObject[]) {
    const previous = beforeClasses.find((item) => sameName(item, gained)) as JsonObject | undefined;
    const current = classes.find((item) => sameName(item, gained));
    if (!previous || !current) {
      // A class taken at this level (multiclass): appended at the level it reaches.
      if (current) {
        changes.push({ kind: "duplicate", list: "class", name: nameOf(gained) });
        continue;
      }
      classes.push(cloneJson(gained));
      changes.push({ kind: "add", list: "class", name: nameOf(gained) });
      continue;
    }
    const delta = toNumber(gained.level) - toNumber(previous.level);
    if (delta > 0) {
      const from = toNumber(current.level);
      current.level = from + delta;
      if (typeof current.hitDiceRemaining === "number") current.hitDiceRemaining += delta;
      changes.push({ kind: "set", path: `class.${nameOf(gained)}.level`, from, to: current.level });
    }
    if (gained.subclass && gained.subclass !== previous.subclass) {
      if (!current.subclass || current.subclass === previous.subclass) {
        changes.push({ kind: "set", path: `class.${nameOf(gained)}.subclass`, from: current.subclass ?? "", to: gained.subclass });
        current.subclass = gained.subclass;
      } else {
        changes.push({ kind: "kept", path: `class.${nameOf(gained)}.subclass`, current: current.subclass, suggested: gained.subclass });
      }
    }
  }
  next.class = classes;
}

function applyHitPoints(next: JsonObject, current: Partial<Player>, before: JsonObject, after: JsonObject, changes: LevelUpChange[]) {
  const gained = toNumber(getPath(after, "stats.maxHitPoints")) - toNumber(getPath(before, "stats.maxHitPoints"));
  if (!gained) return;
  const max = toNumber(current.stats?.maxHitPoints);
  const hp = toNumber(current.stats?.currentHitPoints);
  const nextMax = Math.max(1, max + gained);
  const nextHp = Math.max(0, Math.min(nextMax, hp + gained));
  setPath(next, "stats.maxHitPoints", nextMax);
  setPath(next, "stats.currentHitPoints", nextHp);
  changes.push({ kind: "set", path: "stats.maxHitPoints", from: max, to: nextMax });
  changes.push({ kind: "set", path: "stats.currentHitPoints", from: hp, to: nextHp });
}

function applyLabelList(next: JsonObject, path: string, list: LevelUpList, before: JsonObject, after: JsonObject, changes: LevelUpChange[]) {
  const previous = asArray(getPath(before, path)).map(normalize);
  const items = [...asArray(getPath(next, path))];
  for (const label of asArray(getPath(after, path))) {
    if (previous.includes(normalize(label))) continue;
    if (items.some((item) => normalize(item) === normalize(label))) {
      changes.push({ kind: "duplicate", list, name: String(label) });
      continue;
    }
    items.push(label);
    changes.push({ kind: "add", list, name: String(label) });
  }
  setPath(next, path, items);
}

function applyNamedList(next: JsonObject, path: string, list: LevelUpList, before: JsonObject, after: JsonObject, changes: LevelUpChange[]) {
  const previous = asArray(getPath(before, path));
  const items = [...asArray(getPath(next, path))];
  for (const entry of asArray(getPath(after, path))) {
    const old = previous.find((item) => sameName(item, entry));
    const index = items.findIndex((item) => sameName(item, entry));
    if (!old) {
      if (index >= 0) {
        changes.push({ kind: "duplicate", list, name: nameOf(entry) });
        continue;
      }
      items.push(cloneJson(entry));
      changes.push({ kind: "add", list, name: nameOf(entry) });
      continue;
    }
    // An entry that grows with the level (uses, value): replaced only if the sheet still holds the old one.
    if (index >= 0 && !jsonEquals(old, entry)) {
      const holder: JsonObject = { value: items[index] };
      replaceValue(holder, items[index], "value", old, entry, changes, `${path}.${nameOf(entry)}`);
      items[index] = holder.value;
    }
  }
  setPath(next, path, items);
}

function applySpellcasting(next: JsonObject, before: JsonObject, after: JsonObject, changes: LevelUpChange[]) {
  const blocks = asArray(next.spellcasting) as JsonObject[];
  const previousBlocks = asArray(before.spellcasting) as JsonObject[];
  const blockKey = (block: JsonObject) => `${normalize(block.className)}|${block.isInnate ? "innate" : "levels"}`;
  for (const gainedBlock of asArray(withoutBuilderSpellKeys(after.spellcasting)) as JsonObject[]) {
    const previous = previousBlocks.find((block) => blockKey(block) === blockKey(gainedBlock));
    const current = blocks.find((block) => blockKey(block) === blockKey(gainedBlock));
    if (!current) {
      blocks.push(cloneJson(gainedBlock));
      for (const spell of asArray(gainedBlock.spells)) changes.push({ kind: "add", list: "spells", name: nameOf(spell) });
      continue;
    }
    const label = String(gainedBlock.className ?? "");
    for (const field of ["ability", "saveDC", "attackBonus", "totalSlots"]) {
      replaceValue(current, current[field], field, previous?.[field], gainedBlock[field], changes, `spellcasting.${label}.${field}`);
    }
    const slots = isPlainObject(current.spellSlotsByLevel) ? { ...current.spellSlotsByLevel } : {};
    const previousSlots = isPlainObject(previous?.spellSlotsByLevel) ? previous.spellSlotsByLevel : {};
    for (const [level, slot] of Object.entries(isPlainObject(gainedBlock.spellSlotsByLevel) ? gainedBlock.spellSlotsByLevel : {})) {
      const total = toNumber((slot as JsonObject)?.total);
      const previousTotal = toNumber((previousSlots[level] as JsonObject | undefined)?.total);
      if (total === previousTotal) continue;
      const currentSlot = isPlainObject(slots[level]) ? (slots[level] as JsonObject) : { total: previousTotal, used: 0 };
      const path = `spellcasting.${label}.slots.${level}`;
      if (toNumber(currentSlot.total) === previousTotal) {
        slots[level] = { ...currentSlot, total };
        changes.push({ kind: "set", path, from: previousTotal, to: total });
      } else {
        changes.push({ kind: "kept", path, current: currentSlot.total, suggested: total });
      }
    }
    current.spellSlotsByLevel = slots;
    const spells = [...asArray(current.spells)];
    const previousSpells = asArray(previous?.spells);
    for (const spell of asArray(gainedBlock.spells)) {
      if (previousSpells.some((item) => sameName(item, spell))) continue;
      if (spells.some((item) => sameName(item, spell))) {
        changes.push({ kind: "duplicate", list: "spells", name: nameOf(spell) });
        continue;
      }
      spells.push(cloneJson(spell));
      changes.push({ kind: "add", list: "spells", name: nameOf(spell) });
    }
    current.spells = spells;
  }
  next.spellcasting = blocks;
}

export function computeLevelUpGains(
  before: Record<string, unknown>,
  after: Record<string, unknown>,
  current: Partial<Player>,
): LevelUpGains {
  const changes: LevelUpChange[] = [];
  const next: JsonObject = {};
  for (const key of SHEET_KEYS) next[key] = cloneJson((current as JsonObject)[key] ?? (key === "stats" || key === "affinities" ? {} : []));

  const level = toNumber(current.progression?.level) || 1;
  changes.push({ kind: "set", path: "progression.level", from: level, to: level + 1 });

  applyClasses(next, before, after, changes);
  applyHitPoints(next, current, before, after, changes);
  for (const path of REPLACED_PATHS) {
    replaceValue(next, getPath(current, path), path, getPath(before, path), getPath(after, path), changes);
  }
  for (const skill of Object.keys({
    ...(isPlainObject(getPath(after, "stats.masteries")) ? (getPath(after, "stats.masteries") as JsonObject) : {}),
  })) {
    const path = `stats.masteries.${skill}`;
    replaceValue(next, getPath(current, path), path, getPath(before, path), getPath(after, path), changes);
  }
  for (const { path, list } of LABEL_LISTS) applyLabelList(next, path, list, before, after, changes);
  for (const { path, list } of NAMED_LISTS) applyNamedList(next, path, list, before, after, changes);
  applySpellcasting(next, before, after, changes);

  return { changes, sheet: next as Partial<Player> };
}
