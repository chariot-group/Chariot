import { evaluateBuilder } from "@/lib/rulesetEngine/engine";
import { getPath, isPlainObject } from "@/lib/rulesetEngine/paths";
import type {
  AbilityAllocationMethod,
  BuilderAnswers,
  BuilderRuleset,
  RulesetEntry,
  RulesetLocale,
} from "@/lib/rulesetEngine/types";

/**
 * Base answers of a character without stored builder answers, rebuilt from its sheet through the `data.sheetImport`
 * declaration of the ruleset (data only: no game rule here).
 *
 * @see FR-character-level-up-draft — Character without stored answers
 */

export type SheetImportField = {
  /** Answer written (field id). */
  field: string;
  /** Sheet path read (e.g. `profile.race`, `class.0.level`). */
  from: string;
  /** Catalog types the sheet value is matched against; a number when absent. */
  types?: string[];
  /** `data` key also compared with the sheet value (e.g. `sheetName`). */
  dataKey?: string;
  /** The matched entry is an option of a grant: the answer is `{ [grantId]: [key] }`. */
  asGrant?: boolean;
  /** For a grant of a level above 1: the repeated field holding it, at the grant level (`levelField[level]`). */
  levelField?: string;
  /** An unmatched value blocks the level-up (the class); otherwise it is ignored and reported. */
  required?: boolean;
};

export type SheetImport = {
  fields: SheetImportField[];
  abilities?: { field: string; from: string; method: AbilityAllocationMethod };
};

/** A sheet value the rules do not know, with the catalog type of its field (`race`, `background`…). */
export type SheetImportIgnored = { value: string; type: string };

export type SheetImportResult =
  /** `ignored`: sheet values of non-required fields that match no entry (homebrew race, background…), left unanswered. */
  | { ok: true; answers: BuilderAnswers; ignored: SheetImportIgnored[] }
  /** No declaration in the ruleset: the level-up cannot rebuild the character. */
  | { ok: false; reason: "no-import" }
  /** A value of a required field matches no catalog entry (homebrew class). */
  | { ok: false; reason: "unmatched"; value: string };

const normalize = (value: unknown) =>
  String(value ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim()
    .toLowerCase();

function sheetImportOf(ruleset: BuilderRuleset): SheetImport | null {
  const value = ruleset.data?.sheetImport;
  return isPlainObject(value) && Array.isArray(value.fields) ? (value as unknown as SheetImport) : null;
}

function matchEntry(entries: RulesetEntry[], item: SheetImportField, raw: unknown): RulesetEntry | undefined {
  const wanted = normalize(raw);
  return entries.find(
    (entry) =>
      item.types?.includes(entry.type) &&
      (normalize(entry.key) === wanted ||
        Object.values(entry.label ?? {}).some((label) => normalize(label) === wanted) ||
        (item.dataKey !== undefined && normalize(entry.data?.[item.dataKey]) === wanted)),
  );
}

/** The grant offering `entry` (same option type, matching parent or listed key). */
function grantOffering(entries: RulesetEntry[], entry: RulesetEntry) {
  for (const owner of entries) {
    for (const grant of owner.grants ?? []) {
      if (grant.from.type !== entry.type) continue;
      if (grant.from.keys ? grant.from.keys.includes(entry.key) : grant.from.parentKey === entry.parentKey) {
        return grant;
      }
    }
  }
  return undefined;
}

export function answersFromSheet(input: {
  ruleset: BuilderRuleset;
  entries: RulesetEntry[];
  sheet: Record<string, unknown>;
  locale: RulesetLocale;
  /** Global level of the sheet: the levels already reached. */
  level: number;
}): SheetImportResult {
  const { ruleset, entries, sheet, locale, level } = input;
  const declaration = sheetImportOf(ruleset);
  if (!declaration) return { ok: false, reason: "no-import" };

  const answers: BuilderAnswers = {};
  const ignored: SheetImportIgnored[] = [];
  for (const item of declaration.fields) {
    const raw = getPath(sheet, item.from);
    if (raw === undefined || raw === null || raw === "") continue;
    if (!item.types) {
      const number = Number(raw);
      if (Number.isFinite(number)) answers[item.field] = number;
      continue;
    }
    const entry = matchEntry(entries, item, raw);
    if (!entry) {
      if (item.required) return { ok: false, reason: "unmatched", value: String(raw) };
      ignored.push({ value: String(raw), type: item.types[0] });
      continue;
    }
    if (!item.asGrant) {
      answers[item.field] = entry.key;
      continue;
    }
    const grant = grantOffering(entries, entry);
    if (!grant) continue;
    if (item.levelField && grant.level !== undefined && grant.level > 1) {
      const byLevel = isPlainObject(answers[item.levelField]) ? (answers[item.levelField] as Record<string, unknown>) : {};
      const atLevel = isPlainObject(byLevel[grant.level]) ? (byLevel[grant.level] as Record<string, unknown>) : {};
      answers[item.levelField] = { ...byLevel, [grant.level]: { ...atLevel, [grant.id]: [entry.key] } };
    } else {
      const current = isPlainObject(answers[item.field]) ? (answers[item.field] as Record<string, unknown>) : {};
      answers[item.field] = { ...current, [grant.id]: [entry.key] };
    }
  }

  const abilities = declaration.abilities;
  const scores = abilities ? getPath(sheet, abilities.from) : undefined;
  if (abilities && isPlainObject(scores)) {
    const sheetScores = Object.fromEntries(
      Object.entries(scores).filter(([, value]) => Number.isFinite(Number(value))).map(([key, value]) => [key, Number(value)]),
    );
    const allocation = (values: Record<string, number>) => ({
      method: abilities.method,
      scores: values,
      byMethod: { [abilities.method]: values },
    });
    // The ruleset adds bonuses (racial…) to the base scores: remove them so the projected scores equal the sheet.
    const probe = evaluateBuilder({
      ruleset,
      entries,
      answers: { ...answers, [abilities.field]: allocation(sheetScores) },
      context: { mode: "creation", locale, targetLevel: level },
    });
    const base = Object.fromEntries(
      Object.entries(sheetScores).map(([key, value]) => {
        const projected = Number(getPath(probe.sheet, `${abilities.from}.${key}`));
        return [key, Number.isFinite(projected) ? value - (projected - value) : value];
      }),
    );
    answers[abilities.field] = allocation(base);
  }
  return { ok: true, answers, ignored };
}
