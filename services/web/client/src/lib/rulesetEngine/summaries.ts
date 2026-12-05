import { translate } from "@/lib/rulesetEngine/catalog";
import { evaluateExpression, isTruthy } from "@/lib/rulesetEngine/expressions";
import { isPlainObject, type JsonObject } from "@/lib/rulesetEngine/paths";
import type { ResolvedEntry, RulesetLocale, TranslatedText } from "@/lib/rulesetEngine/types";

/**
 * Summary line of an option (`config.optionSummaries[]` of a select or `grantedChoices` field), e.g. the damage and
 * attack of a weapon computed for the character: « 1d8 + 3 · Tranchant · +5 au toucher ».
 * @see FR-ruleset-character-builder — Equipment page (Weapon choices)
 */
export type OptionSummaryDeclaration = {
  /** Entry types it applies to (default: every option). */
  types?: string[];
  /** JSON Logic values, evaluated in order with `option` and the previous values as `values`. */
  values?: Record<string, unknown>;
  /** The first text whose `when` passes is the summary; none passing gives no summary. */
  texts: { when?: unknown; text: TranslatedText }[];
};

/**
 * Text with its `{var:path}` (value, translated when it is a translated object) and `{label:path}` (catalog label of
 * the key found at the path) tokens resolved in the given scope.
 */
export function fillTemplate(
  text: string,
  scope: object,
  locale: RulesetLocale,
  labelOf: (key: string) => string | undefined,
): string {
  return text.replace(/\{(var|label):([^}]+)\}/g, (_, kind: string, path: string) => {
    const result = evaluateExpression({ var: path.trim() }, scope);
    const value = result.ok ? result.value : undefined;
    if (value === undefined || value === null) return "";
    if (kind === "label") return typeof value === "string" ? (labelOf(value) ?? value) : "";
    if (typeof value === "string") return value;
    if (isPlainObject(value)) return translate(value as TranslatedText, locale) ?? "";
    return String(value);
  });
}

const declarationsOf = (config: unknown): OptionSummaryDeclaration[] =>
  Array.isArray(config)
    ? config.filter((item): item is OptionSummaryDeclaration => isPlainObject(item) && Array.isArray(item.texts))
    : [];

/**
 * Summary of an option: the first declaration of its type with a passing text. `optionScope` already holds the
 * exposed option under `option`.
 */
export function evaluateOptionSummary(
  config: unknown,
  option: ResolvedEntry,
  optionScope: object,
  locale: RulesetLocale,
  labelOf: (key: string) => string | undefined,
): string | undefined {
  for (const declaration of declarationsOf(config)) {
    if (declaration.types && !declaration.types.includes(option.type)) continue;
    const values: JsonObject = {};
    // Own property: shadows a field of the same name in the builder scope (getter on the prototype chain).
    const scope = Object.create(optionScope) as JsonObject;
    Object.defineProperty(scope, "values", { value: values, enumerable: true });
    for (const [name, expression] of Object.entries(declaration.values ?? {})) {
      const result = evaluateExpression(expression, scope);
      values[name] = result.ok ? result.value : null;
    }
    for (const item of declaration.texts) {
      if (item.when !== undefined) {
        const when = evaluateExpression(item.when, scope);
        if (!when.ok || !isTruthy(when.value)) continue;
      }
      const template = translate(item.text, locale);
      const text = template ? fillTemplate(template, scope, locale, labelOf).trim() : "";
      if (text) return text;
    }
  }
  return undefined;
}
