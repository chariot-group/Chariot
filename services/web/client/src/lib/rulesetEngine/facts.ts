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
  const keyLabel = (key: string, type?: string) => {
    const source = type
      ? (catalog.byType.get(type) ?? []).find((candidate) => candidate.key === key)
      : catalog.byKey.get(key);
    return source ? catalog.resolve(source).label : key;
  };
  const result: EntryFact[] = [];
  for (const fact of facts) {
    if (!fact.types.includes(entry.type)) continue;
    const items = factItems(fact, entry, preview, (key) => keyLabel(key, fact.labelsFrom), locale);
    if (items.length)
      result.push({ id: fact.id, label: translate(fact.label, locale) ?? fact.id, format: fact.format, items });
  }
  return result;
}

function factItems(
  fact: RulesetEntryFact,
  entry: ResolvedEntry,
  preview: EntryPreview,
  keyLabel: (key: string) => string,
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
            .map(([key, value]) => ({ label: keyLabel(key), value: value as number }))
        : [];
    case "keys": {
      // A list of keys, of `{ key }` / `{ label }` objects (with an optional `quantity`), or a map of truthy keys.
      if (Array.isArray(raw)) return raw.flatMap((item) => listItem(item, keyLabel, locale));
      return isPlainObject(raw)
        ? Object.entries(raw)
            .filter(([, value]) => Boolean(value))
            .map(([key]) => ({ label: keyLabel(key) }))
        : [];
    }
    case "value": {
      if (typeof raw !== "string" && typeof raw !== "number") return [];
      const text = String(raw);
      const label = fact.valueLabels?.[text] ? translate(fact.valueLabels[text], locale) : keyLabel(text);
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
              return { label: keyLabel(key), ...(typeof value === "number" ? { value } : {}) };
            })
        : [];
    case "die":
      return typeof raw === "number" ? [{ label: `d${raw}` }] : typeof raw === "string" ? [{ label: raw }] : [];
    case "labels":
      return [];
  }
}

function listItem(item: unknown, keyLabel: (key: string) => string, locale: RulesetLocale): EntryFact["items"] {
  if (typeof item === "string") return [{ label: keyLabel(item) }];
  if (!isPlainObject(item)) return [];
  const label = isPlainObject(item.label)
    ? translate(item.label as TranslatedText, locale)
    : typeof item.key === "string"
      ? keyLabel(item.key)
      : undefined;
  if (!label) return [];
  const quantity = typeof item.quantity === "number" && item.quantity > 1 ? item.quantity : undefined;
  return [{ label: quantity ? `${label} ×${quantity}` : label }];
}
