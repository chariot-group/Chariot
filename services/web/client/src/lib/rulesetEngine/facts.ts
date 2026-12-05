import { isPlainObject } from "@/lib/rulesetEngine/paths";
import { translate, type Catalog } from "@/lib/rulesetEngine/catalog";
import type {
  EntryFact,
  ResolvedEntry,
  RulesetEntryFact,
  RulesetLocale,
  TranslatedText,
} from "@/lib/rulesetEngine/types";

/**
 * Technical summary of an entry (`entryFacts`), read from its preview: the state produced by applying the entry
 * alone (its effects, then its attached children), its `data`, and its attached children.
 * @see FR-ruleset-character-builder — Declarative primitives (entryFacts), Web builder UI (details popover)
 */
export type EntryPreview = { state: Record<string, unknown>; children: ResolvedEntry[] };

const readPath = (root: unknown, path: string): unknown =>
  path.split(".").reduce<unknown>((node, segment) => (isPlainObject(node) ? node[segment] : undefined), root);

const isEmptyValue = (value: unknown) =>
  value === undefined ||
  value === null ||
  value === "" ||
  (Array.isArray(value) && value.length === 0) ||
  (isPlainObject(value) && Object.keys(value).length === 0);

export function evaluateEntryFacts(
  facts: readonly RulesetEntryFact[],
  entry: ResolvedEntry,
  preview: EntryPreview,
  catalog: Catalog,
  locale: RulesetLocale,
): EntryFact[] {
  // Label of a key, with the `sheetKey` of its catalog entry (skills) so the UI can show the sheet icon.
  const keyItem = (key: string, type?: string): FactItem => {
    const source = type
      ? (catalog.byType.get(type) ?? []).find((candidate) => candidate.key === key)
      : catalog.byKey.get(key);
    if (!source) return { label: key };
    const resolved = catalog.resolve(source);
    const sheetKey = resolved.data.sheetKey;
    return { label: resolved.label, ...(typeof sheetKey === "string" ? { sheetKey } : {}) };
  };
  const result: EntryFact[] = [];
  for (const fact of facts) {
    if (!fact.types.includes(entry.type)) continue;
    const items = factItems(fact, entry, preview, (key) => keyItem(key, fact.labelsFrom), locale);
    if (items.length)
      result.push({ id: fact.id, label: translate(fact.label, locale) ?? fact.id, format: fact.format, items });
  }
  return result;
}

type FactItem = EntryFact["items"][number];

function factItems(
  fact: RulesetEntryFact,
  entry: ResolvedEntry,
  preview: EntryPreview,
  keyItem: (key: string) => FactItem,
  locale: RulesetLocale,
): EntryFact["items"] {
  if (fact.source.children) {
    const types = fact.source.children;
    return preview.children.filter((child) => types.includes(child.type)).map((child) => ({ label: child.label }));
  }
  const raw =
    fact.source.path !== undefined
      ? readPath(preview.state, fact.source.path)
      : fact.source.data !== undefined
        ? readPath(entry.data, fact.source.data)
        : undefined;
  if (isEmptyValue(raw)) return [];
  switch (fact.format) {
    case "bonuses":
      return isPlainObject(raw)
        ? Object.entries(raw)
            .filter(([, value]) => typeof value === "number" && value !== 0)
            .map(([key, value]) => ({ label: keyItem(key).label, value: value as number }))
        : [];
    case "keys": {
      // A list of keys, of `{ key }` / `{ label }` objects (with an optional `quantity`), or a map of truthy keys.
      if (Array.isArray(raw)) return raw.flatMap((item) => listItem(item, keyItem, locale));
      return isPlainObject(raw)
        ? Object.entries(raw)
            .filter(([, value]) => Boolean(value))
            .map(([key]) => keyItem(key))
        : [];
    }
    case "value": {
      if (typeof raw !== "string" && typeof raw !== "number") return [];
      const text = String(raw);
      const label = fact.valueLabels?.[text] ? translate(fact.valueLabels[text], locale) : keyItem(text).label;
      return [{ label: label ?? text }];
    }
    case "distance":
      return typeof raw === "number" && raw > 0 ? [{ value: raw }] : [];
    case "keyDistances":
      return Array.isArray(raw)
        ? raw
            .filter((item) => isPlainObject(item) && typeof item.key === "string")
            .map((item) => {
              const { key, value } = item as { key: string; value?: unknown };
              return { label: keyItem(key).label, ...(typeof value === "number" ? { value } : {}) };
            })
        : [];
    case "die":
      return typeof raw === "number" ? [{ label: `d${raw}` }] : typeof raw === "string" ? [{ label: raw }] : [];
    case "keyParams":
      return Array.isArray(raw)
        ? raw.filter((item): item is string => typeof item === "string").map((item) => keyParamItem(item, keyItem))
        : [];
    case "labels":
      return [];
  }
}

/** `key` or `key:param`: a `a/b` param is a range in feet (« Lancer (6 m/18 m) »), any other a detail (« (1d10) »). */
function keyParamItem(item: string, keyItem: (key: string) => FactItem): FactItem {
  const separator = item.indexOf(":");
  if (separator < 0) return keyItem(item);
  const param = item.slice(separator + 1);
  const label = keyItem(item.slice(0, separator)).label;
  const range = /^(\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/.exec(param);
  return range
    ? { label, range: [Number(range[1]), Number(range[2])] }
    : { label, ...(param ? { detail: param } : {}) };
}

function listItem(item: unknown, keyItem: (key: string) => FactItem, locale: RulesetLocale): EntryFact["items"] {
  if (typeof item === "string") return [keyItem(item)];
  if (!isPlainObject(item)) return [];
  const fromKey = typeof item.key === "string" ? keyItem(item.key) : undefined;
  const label = isPlainObject(item.label) ? translate(item.label as TranslatedText, locale) : fromKey?.label;
  if (!label) return [];
  const quantity = typeof item.quantity === "number" && item.quantity > 1 ? item.quantity : undefined;
  return [{ label: quantity ? `${label} ×${quantity}` : label }];
}
