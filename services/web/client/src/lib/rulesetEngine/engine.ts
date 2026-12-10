import { allocationValue } from "@/lib/rulesetEngine/allocation";
import {
  buildCatalog,
  buildLabels,
  entryId,
  isEmpty,
  mergeAnswers,
  toCount,
  translate,
  type Catalog,
} from "@/lib/rulesetEngine/catalog";
import { applyEffect, replaceKeyPlaceholder } from "@/lib/rulesetEngine/effects";
import { evaluateEntryFacts } from "@/lib/rulesetEngine/facts";
import { evaluateOptionSummary, fillTemplate } from "@/lib/rulesetEngine/summaries";
import { evaluateExpression, isTruthy } from "@/lib/rulesetEngine/expressions";
import { cloneJson, getPath, isPlainObject, jsonEquals, setPath, type JsonObject } from "@/lib/rulesetEngine/paths";
import {
  type AbilityAllocationAnswer,
  type BuilderAnswers,
  type BuilderContext,
  type BuilderEvaluation,
  type BuilderField,
  type BuilderInput,
  type BuilderIssue,
  type BuilderStep,
  type EntryEffect,
  type EntryFactPlace,
  type EntryGrant,
  type EvaluatedField,
  type EvaluatedGrant,
  type EvaluatedPage,
  type LevelGainFact,
  type OverviewFeature,
  type RulesetLevelGainFact,
  type StateSource,
  type TranslatedText,
  type ResolvedEntry,
  type RulesetAttachment,
  type RulesetCollection,
  type RulesetEntry,
  type RulesetLocale,
} from "@/lib/rulesetEngine/types";

/**
 * Generic, game-system agnostic evaluation of a data-driven character builder.
 * Pure and synchronous: the UI calls it on every input.
 *
 * @see FR-ruleset-character-builder — Builder engine
 */

/** Passes allowed for the state of one page to become stable. */
export const MAX_PAGE_PASSES = 10;
/** Pages generated at most by one repeated step. */
export const MAX_REPEAT_PAGES = 100;
/** Nesting allowed for options chosen through grants (grant of a granted option…). */
const MAX_GRANT_DEPTH = 8;

type Recorded<T> = { index?: number; value: T };

/** Where an entry was first selected: `self.field` (and `self.grant` for an option chosen through a grant). */
type SelectionSource = { field: string; grant?: string };

/** What the pages already processed produced. */
type Progress = {
  effects: JsonObject;
  fieldValues: Record<string, Recorded<unknown>[]>;
  fieldEntries: Record<string, Recorded<ResolvedEntry | ResolvedEntry[] | null>[]>;
  choices: Record<string, ResolvedEntry[]>;
  selected: Record<string, ResolvedEntry[]>;
  applied: string[];
  offered: string[];
  /** Options chosen per offer key (chain of choices that offered the grant). */
  offers: Record<string, ResolvedEntry[]>;
  sources: Record<string, SelectionSource>;
  /** Effects applied on the page being processed (`state.page`). */
  pageEffects: JsonObject;
  /** Spells chosen per `spellSelect` field (and page), with their group (`state.spells`). */
  spellPicks: Record<string, Recorded<{ group: string; spells: unknown[] }>[]>;
  /** Writers of each target under a `breakdowns` path, in application order. */
  contributions: Record<string, StateSource[]>;
};

/**
 * Copy of the progress for one pass: what passes mutate in place (effects, applied and offered lists) is copied,
 * the rest is replaced, never mutated, so it is shared.
 */
function cloneProgress(progress: Progress): Progress {
  return {
    ...progress,
    effects: cloneJson(progress.effects),
    pageEffects: cloneJson(progress.pageEffects),
    fieldValues: { ...progress.fieldValues },
    fieldEntries: { ...progress.fieldEntries },
    choices: { ...progress.choices },
    selected: { ...progress.selected },
    applied: [...progress.applied],
    offered: [...progress.offered],
    offers: { ...progress.offers },
    sources: { ...progress.sources },
    spellPicks: { ...progress.spellPicks },
    contributions: Object.fromEntries(
      Object.entries(progress.contributions).map(([target, list]) => [target, [...list]]),
    ),
  };
}

/** Copies the containers and the entry objects (not their data) of `state.entries` / `choices` / `selected`. */
function copyEntries(node: unknown): unknown {
  if (Array.isArray(node)) return node.map(copyEntries);
  if (!isPlainObject(node)) return node;
  if (typeof node.type === "string" && typeof node.key === "string") return { ...node };
  return Object.fromEntries(Object.entries(node).map(([name, child]) => [name, copyEntries(child)]));
}

type PageRef = { step: BuilderStep; index?: number; repeat: Record<string, unknown> };

function record<T>(list: Recorded<T>[] | undefined, index: number | undefined, value: T): Recorded<T>[] {
  const next = (list ?? []).filter((item) => item.index !== index);
  next.push(index === undefined ? { value } : { index, value });
  return next.sort((a, b) => (a.index ?? -Infinity) - (b.index ?? -Infinity));
}

/** Field types that only display: a `hideWhenEmpty` page made of them and of empty choices is not shown. */
const READ_ONLY_FIELD_TYPES = new Set<string>(["masteryList", "entryOverview", "summary", "levelGains"]);

/** Source fields of a `grantedChoices` / `entryOverview` field: `from` or `fromFields`. */
const fieldSources = (field: BuilderField) => [...(field.from ? [field.from] : []), ...(field.fromFields ?? [])];

/** A blank progress, for previews (an entry applied alone). */
const emptyProgress = (): Progress => ({
  effects: {},
  fieldValues: {},
  fieldEntries: {},
  choices: {},
  selected: {},
  applied: [],
  offered: [],
  offers: {},
  sources: {},
  pageEffects: {},
  spellPicks: {},
  contributions: {},
});

class BuilderEngine {
  private readonly catalog: Catalog;
  private readonly answers: BuilderAnswers;
  private readonly locale: RulesetLocale;
  private readonly fieldSteps = new Map<string, BuilderStep>();
  private progress: Progress = emptyProgress();
  /** Scope of the page being evaluated with the state before it (`before` root of the option summaries). */
  private pageBefore?: object;
  private readonly levels = new Map<string, unknown>();
  private readonly attachments = new Map<string, RulesetAttachment[]>();
  private readonly pages: EvaluatedPage[] = [];
  private readonly issues: BuilderIssue[] = [];

  constructor(private readonly input: BuilderInput) {
    this.locale = input.context.locale;
    this.catalog = buildCatalog(input.entries, this.locale);
    this.answers = mergeAnswers(input.savedAnswers, input.answers);
    for (const step of input.ruleset.flow.steps) {
      for (const field of step.fields) this.fieldSteps.set(field.id, step);
    }
    for (const level of input.ruleset.levels ?? []) this.levels.set(level.type, level.expression);
    for (const attachment of input.ruleset.attachments ?? []) {
      this.attachments.set(attachment.parentType, [...(this.attachments.get(attachment.parentType) ?? []), attachment]);
    }
  }

  run(): BuilderEvaluation {
    const steps = [...this.input.ruleset.flow.steps].sort((a, b) => a.order - b.order);
    const { context } = this.input;
    if (context.mode === "levelUp") {
      // Replay the saved creation and previous level-ups (hidden), then show the level-up pages.
      const replay: BuilderContext = { ...context, mode: "creation", targetLevel: context.currentLevel };
      this.runSteps(steps, replay, false);
    }
    this.runSteps(steps, context, true);

    const finalState = this.composeState(this.progress);
    const state: JsonObject = cloneJson(finalState);
    const scope = this.createScope({ state: finalState, context });
    const formulas: JsonObject = {};
    for (const formula of this.input.ruleset.formulas ?? []) {
      const result = evaluateExpression(formula.expression, scope);
      if (!result.ok) {
        this.addIssue({ code: "expression-error", severity: "error", formulaId: formula.id, message: result.error });
      }
      formulas[formula.id] = result.ok ? result.value : null;
    }
    const sheet: JsonObject = {};
    for (const projection of this.input.ruleset.projection ?? []) {
      const result = evaluateExpression(projection.source, scope);
      if (!result.ok) {
        this.addIssue({
          code: "expression-error",
          severity: "error",
          message: `${projection.target}: ${result.error}`,
        });
        continue;
      }
      if (result.value !== undefined && result.value !== null)
        setPath(sheet, projection.target, cloneJson(result.value));
    }
    for (const collection of this.input.ruleset.collections ?? [])
      state[collection.id] = cloneJson(finalState[collection.id]);
    return {
      pages: this.pages,
      state,
      formulas,
      sheet,
      issues: this.issues,
      sources: cloneJson(this.progress.contributions) as Record<string, StateSource[]>,
    };
  }

  private runSteps(steps: BuilderStep[], context: BuilderContext, shown: boolean) {
    for (const step of steps.filter((candidate) => candidate.modes.includes(context.mode))) {
      for (const page of this.expandStep(step, context, shown)) this.processPage(page, context, shown);
    }
  }

  private expandStep(step: BuilderStep, context: BuilderContext, shown: boolean): PageRef[] {
    if (!step.repeat) return [{ step, repeat: {} }];
    const scope = this.createScope({ state: this.composeState(this.progress), context });
    const from = evaluateExpression(step.repeat.from, scope);
    const to = evaluateExpression(step.repeat.to, scope);
    const start = from.ok ? toCount(from.value) : undefined;
    const end = to.ok ? toCount(to.value) : undefined;
    if (start === undefined || end === undefined) {
      if (shown) {
        this.addIssue({
          code: "invalid-repeat",
          severity: "error",
          stepId: step.id,
          message: from.ok ? undefined : from.error,
        });
      }
      return [];
    }
    const pages: PageRef[] = [];
    for (let index = start; index <= end && pages.length < MAX_REPEAT_PAGES; index += 1) {
      pages.push({ step, index, repeat: { index } });
    }
    return pages;
  }

  private processPage(page: PageRef, context: BuilderContext, shown: boolean) {
    const base: Progress = { ...this.progress, pageEffects: {} };
    const visibility = this.createScope({ state: this.composeState(base), context, repeat: page.repeat });
    // Formulas as they were before the page: the `before` root of the option summaries (« 14 (+2) → 16 (+3) »).
    this.pageBefore = visibility;
    if (page.step.visibleWhen !== undefined) {
      const visible = evaluateExpression(page.step.visibleWhen, visibility);
      if (!visible.ok && shown) {
        this.addIssue({ code: "expression-error", severity: "error", stepId: page.step.id, message: visible.error });
      }
      if (!visible.ok || !isTruthy(visible.value)) return;
    }

    let previousValues = new Map<string, unknown>();
    let previousEntries = new Map<string, ResolvedEntry | ResolvedEntry[] | null>();
    // States are compared as JSON taken before a scope decorates them with lazy getters.
    let previousState = this.composeState(base, page, previousEntries);
    let previousJson = JSON.stringify(previousState);
    let result: PassResult | undefined;
    let stable = false;
    for (let pass = 0; pass < MAX_PAGE_PASSES; pass += 1) {
      result = this.runPass(page, context, base, previousState, previousValues, previousEntries);
      const nextState = this.composeState(result.progress, page, result.pageEntries);
      const nextJson = JSON.stringify(nextState);
      if (nextJson === previousJson && jsonEquals([...result.pageValues], [...previousValues])) {
        stable = true;
        break;
      }
      previousState = nextState;
      previousJson = nextJson;
      previousValues = result.pageValues;
      previousEntries = result.pageEntries;
    }
    if (!result) return;
    this.progress = result.progress;
    if (!shown) return;
    this.fillLevelGains(page, context, base, result);
    // Nothing to choose: its choice fields offer nothing and the others only display (e.g. the skills list).
    if (
      page.step.hideWhenEmpty &&
      result.fields.every((field) =>
        field.type === "grantedChoices" ? !field.grants?.length : READ_ONLY_FIELD_TYPES.has(field.type),
      )
    )
      return;

    const pageIssues = [...result.issues];
    if (!stable) {
      pageIssues.push({ code: "unstable-state", severity: "error", stepId: page.step.id, index: page.index });
    }
    pageIssues.forEach((issue) => this.addIssue(issue));
    this.pages.push({
      key: page.index === undefined ? page.step.id : `${page.step.id}:${page.index}`,
      stepId: page.step.id,
      ...(page.index !== undefined ? { index: page.index } : {}),
      title: translate(page.step.title, this.locale, page.repeat) ?? page.step.id,
      breadcrumb: translate(page.step.breadcrumb, this.locale, page.repeat) ?? page.step.id,
      ...(page.step.description ? { description: translate(page.step.description, this.locale, page.repeat) } : {}),
      fields: result.fields,
      cards: (page.step.cards ?? []).map((card) => ({
        id: card.id,
        title: translate(card.title, this.locale, page.repeat) ?? card.id,
        ...(card.description ? { description: translate(card.description, this.locale, page.repeat) } : {}),
        fields: card.fields,
        ...(card.selectSlots
          ? {
              selectSlots: card.selectSlots.map((slot) => ({ select: slot.select, fields: slot.fields })),
            }
          : {}),
      })),
      complete: !pageIssues.some((issue) => issue.severity === "error"),
    });
  }

  private runPass(
    page: PageRef,
    context: BuilderContext,
    base: Progress,
    state: JsonObject,
    previousValues: Map<string, unknown>,
    previousEntries: Map<string, ResolvedEntry | ResolvedEntry[] | null>,
  ): PassResult {
    const work = cloneProgress(base);
    const pass: PassResult = {
      progress: work,
      pageValues: new Map(),
      pageEntries: new Map(),
      fields: [],
      issues: [],
    };
    const scope = this.createScope({
      state,
      context,
      repeat: page.repeat,
      page,
      pageValues: pass.pageValues,
      previousValues,
    });
    const issue = (fieldId: string, code: BuilderIssue["code"], severity: BuilderIssue["severity"], extra = {}) =>
      pass.issues.push({
        code,
        severity,
        stepId: page.step.id,
        fieldId,
        ...(page.index !== undefined ? { index: page.index } : {}),
        ...extra,
      });
    const evaluate = (fieldId: string, expression: unknown, data: object = scope): unknown => {
      const result = evaluateExpression(expression, data);
      if (!result.ok) {
        issue(fieldId, "expression-error", "error", { message: result.error });
        return null;
      }
      return result.value;
    };

    // Entries selected on previous pages may reach the level of new children on this page.
    this.attachReachedChildren(work, scope);
    for (const field of page.step.fields) {
      if (field.visibleWhen !== undefined && !isTruthy(evaluate(field.id, field.visibleWhen))) {
        pass.pageValues.set(field.id, null);
        continue;
      }
      const evaluated = this.evaluateField(field, page, scope, work, pass, evaluate, issue, previousEntries);
      pass.pageValues.set(field.id, evaluated.value);
      work.fieldValues[field.id] = record(work.fieldValues[field.id], page.index, evaluated.value);
      pass.fields.push(evaluated);

      if (evaluated.required && this.isMissing(field, evaluated.value)) issue(field.id, "required", "error");
      if (
        field.validation !== undefined &&
        !isEmpty(evaluated.value) &&
        !isTruthy(evaluate(field.id, field.validation))
      ) {
        const message = this.validationMessage(field, scope);
        // `config.validationSeverity: "warning"`: advised, never blocking (e.g. the multiclass prerequisites).
        const severity = field.config?.validationSeverity === "warning" ? "warning" : "error";
        issue(field.id, "validation-failed", severity, message ? { message } : {});
      }
    }
    this.attachReachedChildren(work, scope);
    for (const fieldId of pass.pageEntries.keys()) {
      work.fieldEntries[fieldId] = record(
        work.fieldEntries[fieldId],
        page.index,
        pass.pageEntries.get(fieldId) ?? null,
      );
    }
    return pass;
  }

  private isMissing(field: BuilderField, value: unknown): boolean {
    if (field.type !== "abilityAllocation") return isEmpty(value);
    return !isPlainObject(value) || Object.keys(value).length <= 1;
  }

  private evaluateField(
    field: BuilderField,
    page: PageRef,
    scope: object,
    work: Progress,
    pass: PassResult,
    evaluate: (fieldId: string, expression: unknown, data?: object) => unknown,
    issue: IssueReporter,
    previousEntries: Map<string, ResolvedEntry | ResolvedEntry[] | null>,
  ): EvaluatedField {
    const raw = this.rawAnswer(field.id, page);
    const answered = raw !== undefined && raw !== null;
    const required = field.requiredWhen !== undefined && isTruthy(evaluate(field.id, field.requiredWhen));
    const locked = field.locked === true;
    const suggestion =
      field.type === "computed"
        ? evaluate(field.id, field.formula)
        : field.default !== undefined
          ? evaluate(field.id, field.default)
          : undefined;
    const evaluated: EvaluatedField = {
      id: field.id,
      type: field.type,
      label: translate(field.label, this.locale, page.repeat) ?? field.id,
      ...(field.help ? { help: translate(field.help, this.locale, page.repeat) } : {}),
      ...(field.placeholder ? { placeholder: translate(field.placeholder, this.locale, page.repeat) } : {}),
      ...(field.sheetHelp ? { sheetHelp: field.sheetHelp } : {}),
      required,
      locked,
      suggestion: suggestion ?? null,
      value: null,
      answered,
      ...(field.config ? { config: field.config } : {}),
    };

    switch (field.type) {
      case "entitySelect":
      case "multiSelect": {
        const options = this.fieldOptions(field, scope, evaluate);
        // Keys of the options failing an expression read with `option` (none when the field declares none).
        const failing = (expression: unknown) =>
          new Set(
            expression === undefined
              ? []
              : options
                  .filter((option) => !this.optionPasses(expression, option, scope, field.id, evaluate))
                  .map((option) => option.key),
          );
        // Options failing `optionsEnabled` stay listed, disabled with their reason, and cannot be chosen; with
        // `config.optionsEnabledSeverity: "warning"` they stay selectable, the reason shown as a warning.
        const failingKeys = failing(field.optionsEnabled);
        const warnOnly = field.config?.optionsEnabledSeverity === "warning";
        // `config.selectableWhen`: options locked whatever the severity (e.g. other classes until « Multiclasser »).
        const lockedKeys = failing(field.config?.selectableWhen);
        const disabledKeys = new Set([...lockedKeys, ...(warnOnly ? [] : failingKeys)]);
        evaluated.options = options.map((option) =>
          this.decorateOption(
            this.withSummary(
              this.withValues(option, scope, { field: field.id }),
              field,
              scope,
              [raw].flat().includes(option.key),
            ),
            field,
            lockedKeys.has(option.key)
              ? "locked"
              : failingKeys.has(option.key)
                ? warnOnly
                  ? "warning"
                  : "disabled"
                : undefined,
          ),
        );
        // A chosen option not advised: a warning naming it and its reason (« Roublard : 13 en Dextérité conseillé pour multiclasser »).
        const warnChosen = (keys: string[]) =>
          keys
            .filter((key) => warnOnly && failingKeys.has(key) && !lockedKeys.has(key))
            .forEach((key) => {
              const option = evaluated.options?.find((candidate) => candidate.key === key);
              const message = [option?.label, option?.warning].filter(Boolean).join(" : ");
              issue(field.id, "validation-failed", "warning", message ? { message } : {});
            });
        const optionKeys = new Set(
          options.filter((option) => !disabledKeys.has(option.key)).map((option) => option.key),
        );
        const check = (key: unknown, report: boolean): ResolvedEntry | null => {
          if (typeof key !== "string") {
            if (report) issue(field.id, "invalid-value", "error");
            return null;
          }
          if (optionKeys.has(key)) return options.find((option) => option.key === key) ?? null;
          if (report) {
            const known = (this.catalog.byType.get(field.source?.type ?? "") ?? []).some((entry) => entry.key === key);
            issue(field.id, known ? "answer-dropped" : "unknown-entry", known ? "warning" : "error", { message: key });
          }
          return null;
        };
        if (field.type === "entitySelect") {
          // A single option is the obvious suggestion when the field declares none.
          const fallback = suggestion ?? (options.length === 1 ? options[0].key : undefined);
          if (suggestion === undefined && fallback !== undefined) evaluated.suggestion = fallback;
          const entry =
            (answered ? check(raw, true) : null) ?? (fallback !== undefined ? check(fallback, false) : null);
          evaluated.value = entry?.key ?? null;
          if (entry) warnChosen([entry.key]);
          pass.pageEntries.set(field.id, entry);
          // `config.noEffects`: a planned choice (e.g. the second class of a multiclass, applied through its levels).
          if (entry && field.config?.noEffects !== true) this.applyEntry(entry, work, scope, { field: field.id });
        } else {
          const keys = answered ? (Array.isArray(raw) ? raw : [raw]) : Array.isArray(suggestion) ? suggestion : [];
          const chosen = keys
            .map((key) => check(key, answered))
            .filter((entry): entry is ResolvedEntry => entry !== null);
          evaluated.value = chosen.map((entry) => entry.key);
          warnChosen(evaluated.value as string[]);
          pass.pageEntries.set(field.id, chosen);
          chosen.forEach((entry) => this.applyEntry(entry, work, scope, { field: field.id }));
          this.countIssues(field, evaluated, chosen.length, evaluate, issue);
        }
        break;
      }
      case "grantedChoices": {
        const owners = this.ownersOf(fieldSources(field), page, pass, previousEntries);
        // Grouped choices: only the grants whose options are of these types (all the others when absent), and on
        // level pages only the grants of a level from `minGrantLevel` (the level-1 ones go to the thematic pages).
        const optionTypes = Array.isArray(field.config?.optionTypes) ? (field.config.optionTypes as string[]) : null;
        // Grants left to a later thematic page (e.g. skill choices of the level pages in creation).
        const excludedTypes =
          field.config?.excludeOptionTypes === undefined
            ? []
            : [evaluate(field.id, field.config.excludeOptionTypes)]
                .flat()
                .filter((type): type is string => typeof type === "string");
        const minGrantLevel =
          field.config?.minGrantLevel === undefined
            ? undefined
            : toCount(evaluate(field.id, field.config.minGrantLevel));
        const answer = isPlainObject(raw) ? (raw as Record<string, unknown>) : {};
        const grants: EvaluatedGrant[] = [];
        const value: Record<string, string[]> = {};
        const visited = new Set<string>();
        /** `chain` identifies how the owner was reached, so a repeatable option offers its grants again. */
        const visit = (owner: ResolvedEntry, depth: number, chain: string) => {
          const source = this.catalog.get(owner.type, owner.key);
          const ownerChain = `${chain}/${entryId(owner)}`;
          if (!source || depth > MAX_GRANT_DEPTH || visited.has(ownerChain)) return;
          visited.add(ownerChain);
          const ownerScope = this.selfScope(scope, owner, work.sources[entryId(owner)]);
          const ownerLevel = this.declaredLevel(owner, scope);
          for (const grant of source.grants ?? []) {
            const offerKey = `${ownerChain}:${grant.id}`;
            if (work.offered.includes(offerKey)) {
              // Offered on a previous page: its options may now offer their own grants or children.
              (work.offers[offerKey] ?? []).forEach((option) => visit(option, depth + 1, offerKey));
              continue;
            }
            if (grant.level !== undefined && ownerLevel !== undefined && ownerLevel < grant.level) continue;
            if (optionTypes && !optionTypes.includes(grant.from.type)) continue;
            if (excludedTypes.includes(grant.from.type)) continue;
            if (minGrantLevel !== undefined && grant.level !== undefined && grant.level < minGrantLevel) continue;
            if (grant.when !== undefined && !isTruthy(evaluate(field.id, grant.when, ownerScope))) continue;
            work.offered.push(offerKey);
            // `optionsFilter` reads the state as it is now (previous pages, then what this pass applied before the
            // grant), so a choice never validates itself through its own effects (e.g. expertise on a mastered skill).
            const filterScope =
              grant.optionsFilter === undefined
                ? undefined
                : this.withRoot(ownerScope, "state", this.composeState(work, page, pass.pageEntries));
            const options = this.grantOptions(grant.from).filter(
              (option) =>
                !filterScope || this.optionPasses(grant.optionsFilter, option, filterScope, field.id, evaluate),
            );
            // Source of what an option writes; on a level page the level names it (« +2 à une caractéristique · Niveau 4 »).
            const sourceLabel =
              page.index !== undefined
                ? `${owner.label} · ${translate(page.step.breadcrumb, this.locale, page.repeat) ?? page.index}`
                : grant.label
                  ? `${owner.label} (${translate(grant.label, this.locale)})`
                  : owner.label;
            const take = (option: ResolvedEntry) => {
              this.applyEffects(replaceKeyPlaceholder(grant.effects ?? [], option.key), work, ownerScope, sourceLabel);
              this.applyEntry(option, work, scope, { field: field.id, grant: grant.id });
              visit(option, depth + 1, offerKey);
            };
            if (grant.kind === "give") {
              // Given, not chosen (equipment pack lines): applied like a choice, never shown, no count.
              work.choices[grant.id] = options;
              work.offers[offerKey] = options;
              options.forEach(take);
              continue;
            }
            const expectedCount = toCount(evaluate(field.id, grant.count, ownerScope)) ?? 0;
            const rawChoice = answer[grant.id];
            const suggestedKeys = this.grantSuggestion(grant, options, expectedCount, (expression) =>
              evaluate(field.id, expression, ownerScope),
            );
            // No answer: the obvious choice (or the grant default) applies as a suggestion; an explicit `[]` stays empty.
            const suggested = rawChoice === undefined || rawChoice === null;
            const keys = suggested ? suggestedKeys : Array.isArray(rawChoice) ? rawChoice : [rawChoice];
            const chosen: ResolvedEntry[] = [];
            for (const key of keys) {
              const option = options.find((candidate) => candidate.key === key);
              if (option) {
                if (!chosen.includes(option)) chosen.push(option);
                continue;
              }
              const known = typeof key === "string" && this.catalog.byKey.has(key);
              issue(field.id, known ? "answer-dropped" : "unknown-entry", known ? "warning" : "error", {
                grantId: grant.id,
                message: String(key),
              });
            }
            // The count is imposed (decision 2026-11-30): fewer or more is an error that blocks « Next ». Options
            // already acquired elsewhere cannot be picked, so the count never asks for more than what is left.
            const acquired = this.acquiredOptions(grant, options, work);
            const selectable = options.length - Object.keys(acquired.acquired ?? {}).length;
            const required = Math.min(expectedCount, Math.max(selectable, 0));
            if (chosen.length < required) issue(field.id, "count-not-reached", "error", { grantId: grant.id });
            if (chosen.length > expectedCount) issue(field.id, "count-exceeded", "error", { grantId: grant.id });
            work.choices[grant.id] = chosen;
            work.offers[offerKey] = chosen;
            value[grant.id] = chosen.map((option) => option.key);
            grants.push({
              key: offerKey,
              id: grant.id,
              ...(grant.label ? { label: translate(grant.label, this.locale) } : {}),
              ...(grant.description ? { description: translate(grant.description, this.locale) } : {}),
              suggested: suggested && chosen.length > 0,
              ownerKey: owner.key,
              ownerLabel: owner.label,
              fromType: grant.from.type,
              effects: grant.effects ?? [],
              ...acquired,
              options: options.map((option) =>
                this.withSummary(
                  this.withValues(option, scope, { field: field.id, grant: grant.id }),
                  field,
                  scope,
                  value[grant.id].includes(option.key),
                ),
              ),
              expectedCount,
              chosen: value[grant.id],
            });
            chosen.forEach(take);
          }
          this.attachedChildren(owner, work).forEach((child) => visit(child, depth + 1, ownerChain));
        };
        owners.forEach((owner) => visit(owner, 0, ""));
        // Choices of a grant no longer offered (e.g. the dwarf subrace after choosing an elf) are dropped: a warning
        // (announced by the view), never applied. An explicit `[]` is not a choice.
        const offeredIds = new Set(grants.map((grant) => grant.id));
        for (const [grantId, rawChoice] of Object.entries(answer)) {
          const keys = rawChoice === undefined || rawChoice === null ? [] : [rawChoice].flat();
          if (offeredIds.has(grantId) || !keys.length) continue;
          issue(field.id, "answer-dropped", "warning", { grantId, message: keys.map(String).join(", ") });
        }
        evaluated.grants = grants;
        evaluated.value = value;
        break;
      }
      case "abilityAllocation":
        evaluated.methods = field.methods ?? [];
        evaluated.value = allocationValue(field, raw, answered, (code, severity) => issue(field.id, code, severity));
        break;
      case "checkbox": {
        // A yes / no answer (e.g. « Multiclasser à ce niveau »), unchecked unless the field declares a default.
        if (answered && typeof raw !== "boolean") issue(field.id, "invalid-value", "error");
        evaluated.value = answered && typeof raw === "boolean" ? raw : suggestion === true;
        break;
      }
      case "number":
      case "text": {
        const expected = field.type === "number" ? "number" : "string";
        if (answered && typeof raw !== expected) issue(field.id, "invalid-value", "error");
        evaluated.value = answered && typeof raw === expected ? raw : (suggestion ?? null);
        break;
      }
      case "computed": {
        const valid = answered && ["number", "string", "boolean"].includes(typeof raw);
        evaluated.value = !locked && valid ? raw : (suggestion ?? null);
        break;
      }
      case "spellSelect": {
        const spells = answered ? (Array.isArray(raw) ? raw : [raw]) : [];
        const valid = spells.filter(
          (spell) => isPlainObject(spell) && typeof spell.name === "string" && typeof spell.level === "number",
        );
        if (valid.length !== spells.length) issue(field.id, "invalid-value", "error");
        evaluated.value = valid;
        if (field.spellFilter) {
          evaluated.spellFilter = {
            className: evaluate(field.id, field.spellFilter.className),
            minLevel: evaluate(field.id, field.spellFilter.minLevel),
            maxLevel: evaluate(field.id, field.spellFilter.maxLevel),
          };
        }
        this.countIssues(field, evaluated, valid.length, evaluate, issue);
        const group =
          field.spellGroup !== undefined ? evaluate(field.id, field.spellGroup) : evaluated.spellFilter?.className;
        work.spellPicks[field.id] = record(work.spellPicks[field.id], page.index, {
          group: group === undefined || group === null || group === "" ? field.id : String(group),
          spells: valid,
        });
        break;
      }
      case "summary":
      // The photo stays in the browser (a file, not an answer): nothing to evaluate nor project.
      case "avatar":
        break;
      case "masteryList": {
        const path = String(field.config?.path ?? "");
        const type = String(field.config?.entryType ?? "");
        evaluated.masteries = (this.catalog.byType.get(type) ?? []).map((source) => {
          const entry = this.catalog.resolve(source);
          const level = Number(getPath(work.effects, `${path}.${entry.key}`) ?? 0);
          return {
            entry: this.withValues(entry, scope, { field: field.id }),
            level: Number.isFinite(level) ? level : 0,
            sources: (work.contributions[`${path}.${entry.key}`] ?? []).map((item) => item.label),
          };
        });
        break;
      }
      case "levelGains": {
        // Progression facts here (expressions of the page); features and new entries once the page is stable.
        evaluated.gains = { entries: [], features: [], facts: this.levelGainFacts(field, scope, page) };
        break;
      }
      case "entryOverview": {
        // Features up to a level per source field (`config.levelByField`, e.g. the levels of the second class), else
        // `config.level`.
        const levelOf = (fieldId: string) => {
          const byField = isPlainObject(field.config?.levelByField)
            ? (field.config.levelByField as Record<string, unknown>)[fieldId]
            : undefined;
          const expression = byField ?? field.config?.level;
          return toCount(expression === undefined ? undefined : evaluate(field.id, expression));
        };
        const seen = new Set<string>();
        evaluated.overview = fieldSources(field).flatMap((sourceField) =>
          this.overviewOwners(this.ownersOf([sourceField], page, pass, previousEntries), work)
            .filter((owner) => !seen.has(entryId(owner)) && Boolean(seen.add(entryId(owner))))
            .map((owner) => ({
              entry: owner,
              facts: this.optionFacts(owner, scope, work.sources[entryId(owner)] ?? { field: sourceField }, "overview"),
              features: this.overviewFeatures(owner, work, scope, levelOf(sourceField)),
            })),
        );
        break;
      }
    }
    evaluated.answered = answered && evaluated.value !== null;
    return evaluated;
  }

  private countIssues(
    field: BuilderField,
    evaluated: EvaluatedField,
    count: number,
    evaluate: (fieldId: string, expression: unknown) => unknown,
    issue: IssueReporter,
  ) {
    evaluated.count = count;
    if (field.count === undefined) return;
    const expected = toCount(evaluate(field.id, field.count));
    if (expected === undefined) return;
    evaluated.expectedCount = expected;
    // Imposed count (decision 2026-11-30): fewer or more blocks « Next ».
    if (count < expected) issue(field.id, "count-not-reached", "error");
    if (count > expected) issue(field.id, "count-exceeded", "error");
  }

  private fieldOptions(
    field: BuilderField,
    scope: object,
    evaluate: (fieldId: string, expression: unknown, data?: object) => unknown,
  ): ResolvedEntry[] {
    if (!field.source) return [];
    const candidates = (this.catalog.byType.get(field.source.type) ?? []).filter(
      (entry) => field.source?.parentKey === undefined || entry.parentKey === field.source.parentKey,
    );
    return candidates
      .map((entry) => this.catalog.resolve(entry))
      .filter(
        (option) =>
          field.optionsFilter === undefined ||
          this.optionPasses(field.optionsFilter, option, scope, field.id, evaluate),
      );
  }

  private optionPasses(
    expression: unknown,
    option: ResolvedEntry,
    scope: object,
    fieldId: string,
    evaluate: (fieldId: string, expression: unknown, data?: object) => unknown,
  ) {
    const optionScope = Object.create(scope) as JsonObject;
    optionScope.option = this.expose(option, scope);
    return isTruthy(evaluate(fieldId, expression, optionScope));
  }

  /**
   * Option of a select field with its hint (`config.optionHint`) and, when failing `optionsEnabled`, its reason
   * (`config.disabledReason`): disabled, or only a warning (`config.optionsEnabledSeverity: "warning"`). A `locked`
   * option (failing `config.selectableWhen`) is disabled with the translated `config.unselectableReason`.
   */
  private decorateOption(
    option: ResolvedEntry,
    field: BuilderField,
    failing: "disabled" | "warning" | "locked" | undefined,
  ): ResolvedEntry {
    const text = (path: unknown) =>
      typeof path === "string" ? this.localizedText(getPath(option.data, path)) : undefined;
    const hint = text(field.config?.optionHint);
    const reason =
      failing === "locked"
        ? this.localizedText(field.config?.unselectableReason)
        : failing
          ? text(field.config?.disabledReason)
          : undefined;
    const disabled = failing === "disabled" || failing === "locked";
    return {
      ...option,
      ...(hint ? { hint } : {}),
      ...(disabled ? { disabled: true } : {}),
      ...(disabled && reason ? { disabledReason: reason } : {}),
      ...(failing === "warning" && reason ? { warning: reason } : {}),
    };
  }

  /** A string, or a translated object in the user's locale. */
  private localizedText(value: unknown): string | undefined {
    if (typeof value === "string") return value;
    if (isPlainObject(value)) return translate(value as TranslatedText, this.locale) || undefined;
    return undefined;
  }

  /** `validationMessage` with its `{var:path}` tokens resolved in the field scope. */
  private validationMessage(field: BuilderField, scope: object): string | undefined {
    const text = translate(field.validationMessage, this.locale);
    if (!text) return undefined;
    return fillTemplate(text, scope, this.locale, (key) => this.catalogLabel(key));
  }

  /** Label of the catalog entry of that key, in the user's locale. */
  private catalogLabel(key: string): string | undefined {
    const entry = this.catalog.byKey.get(key);
    return entry ? this.catalog.resolve(entry).label : undefined;
  }

  /**
   * Option with its summary line (`config.optionSummaries`, e.g. the damage and attack of a weapon computed for the
   * character, the score of an ability before and after the page).
   * @see FR-ruleset-character-builder — Equipment page (Weapon choices), Level-up (Ability choices of a level page)
   */
  private withSummary(option: ResolvedEntry, field: BuilderField, scope: object, chosen: boolean): ResolvedEntry {
    const config = field.config?.optionSummaries;
    if (config === undefined) return option;
    // `option.chosen`: chosen in this field or grant; `before`: formulas before the page (the page scope otherwise).
    const optionScope = this.withRoot(scope, "option", this.expose(option, scope, { chosen }));
    Object.defineProperty(optionScope, "before", { value: this.pageBefore ?? scope, enumerable: true });
    const summary = evaluateOptionSummary(config, option, optionScope, this.locale, (key) => this.catalogLabel(key));
    return summary ? { ...option, summary } : option;
  }

  /**
   * Suggested options of a grant without answer: its `default` (keys, or JSON Logic giving keys), else every option
   * when there are not more options than the expected count (the obvious choice).
   */
  private grantSuggestion(
    grant: EntryGrant,
    options: ResolvedEntry[],
    expectedCount: number,
    evaluate: (expression: unknown) => unknown,
  ): string[] {
    if (grant.default !== undefined) {
      const value = evaluate(grant.default);
      const keys = (Array.isArray(value) ? value : [value]).filter((key): key is string => typeof key === "string");
      return keys.filter((key) => options.some((option) => option.key === key));
    }
    return options.length > 0 && options.length <= expectedCount ? options.map((option) => option.key) : [];
  }

  private grantOptions(from: { type: string; parentKey?: string; keys?: string[] }): ResolvedEntry[] {
    const candidates = (this.catalog.byType.get(from.type) ?? []).filter(
      (entry) => from.parentKey === undefined || entry.parentKey === from.parentKey,
    );
    if (!from.keys) return candidates.map((entry) => this.catalog.resolve(entry));
    return from.keys
      .map((key) => candidates.find((entry) => entry.key === key))
      .filter((entry): entry is RulesetEntry => entry !== undefined)
      .map((entry) => this.catalog.resolve(entry));
  }

  /** Entries chosen in the source fields (`from` / `fromFields`) of a `grantedChoices` or `entryOverview` field. */
  private ownersOf(
    fromFieldIds: string[],
    page: PageRef,
    pass: PassResult,
    previousEntries: Map<string, ResolvedEntry | ResolvedEntry[] | null>,
  ): ResolvedEntry[] {
    const owners: ResolvedEntry[] = [];
    for (const fromFieldId of fromFieldIds) {
      const onPage = page.step.fields.some((field) => field.id === fromFieldId);
      const value = onPage
        ? pass.pageEntries.has(fromFieldId)
          ? pass.pageEntries.get(fromFieldId)
          : previousEntries.get(fromFieldId)
        : (this.progress.fieldEntries[fromFieldId] ?? []).flatMap((item) => item.value ?? []);
      if (!value) continue;
      for (const entry of Array.isArray(value) ? value : [value]) {
        if (!owners.some((owner) => entryId(owner) === entryId(entry))) owners.push(entry);
      }
    }
    return owners;
  }

  /**
   * Records an entry as selected, applies its own effects once (first selection), then attaches its
   * children whose level is reached.
   */
  private applyEntry(entry: ResolvedEntry, work: Progress, scope: object, source: SelectionSource, minLevel?: number) {
    const id = entryId(entry);
    const selected = work.selected[entry.type] ?? [];
    if (!selected.some((item) => item.key === entry.key)) work.selected[entry.type] = [...selected, entry];
    work.sources[id] ??= source;
    if (!work.applied.includes(id)) {
      work.applied.push(id);
      const effects = this.catalog.get(entry.type, entry.key)?.effects ?? [];
      this.applyEffects(effects, work, this.selfScope(scope, entry, work.sources[id]), entry.label);
    }
    this.attachChildren(entry, work, scope, minLevel);
  }

  /**
   * Attaches the children (`attachments`) of a selected entry whose `level` the parent reached (at least `minLevel`:
   * an option previewed before being chosen counts as level 1).
   */
  private attachChildren(parent: ResolvedEntry, work: Progress, scope: object, minLevel?: number) {
    const declarations = this.attachments.get(parent.type);
    if (!declarations) return;
    const declared = this.declaredLevel(parent, scope);
    const parentLevel = declared === undefined ? undefined : Math.max(declared, minLevel ?? 0);
    for (const attachment of declarations) {
      const children = (this.catalog.byType.get(attachment.childType) ?? [])
        .filter((child) => child.parentKey === parent.key)
        .filter((child) => typeof child.level !== "number" || parentLevel === undefined || child.level <= parentLevel)
        .sort((a, b) => (a.level ?? 0) - (b.level ?? 0) || a.key.localeCompare(b.key));
      for (const child of children) {
        const resolved = this.catalog.resolve(child);
        if (work.applied.includes(entryId(resolved))) continue;
        if (attachment.when !== undefined) {
          const when = evaluateExpression(attachment.when, this.selfScope(scope, resolved));
          if (!when.ok || !isTruthy(when.value)) continue;
        }
        this.applyEntry(resolved, work, scope, work.sources[entryId(parent)] ?? { field: "" });
      }
    }
  }

  private attachReachedChildren(work: Progress, scope: object) {
    for (const entries of Object.values(work.selected)) {
      [...entries].forEach((entry) => this.attachChildren(entry, work, scope));
    }
  }

  /** Children currently attached to an entry. */
  private attachedChildren(parent: ResolvedEntry, work: Progress): ResolvedEntry[] {
    return (this.attachments.get(parent.type) ?? []).flatMap((attachment) =>
      (work.selected[attachment.childType] ?? []).filter((child) => child.parentKey === parent.key),
    );
  }

  /** Level from the `levels` declaration of the entry type, `undefined` without declaration. */
  private declaredLevel(entry: ResolvedEntry, scope: object): number | undefined {
    const expression = this.levels.get(entry.type);
    if (expression === undefined) return undefined;
    const self = this.expose(entry, scope, {}, false);
    const result = evaluateExpression(expression, this.withRoot(scope, "self", self));
    return result.ok ? toCount(result.value) : undefined;
  }

  /**
   * Entry as read by expressions: `values` (and `level` when its type declares one) are evaluated lazily
   * in the given scope, with `self` = the entry.
   */
  private expose(entry: ResolvedEntry, scope: object, extra: JsonObject = {}, withLevel = true): JsonObject {
    const exposed: JsonObject = { ...entry, ...extra };
    this.decorate(exposed, scope, withLevel);
    return exposed;
  }

  private decorate(target: JsonObject, scope: object, withLevel = true) {
    if (typeof target.type !== "string" || typeof target.key !== "string") return;
    const source = this.catalog.get(target.type, target.key);
    if (!source) return;
    const parent = source.parentKey ? this.catalog.byKey.get(source.parentKey) : undefined;
    Object.defineProperty(target, "parent", {
      configurable: true,
      enumerable: false,
      get: () => (parent ? this.expose(this.catalog.resolve(parent), scope) : null),
    });
    Object.defineProperty(target, "children", {
      configurable: true,
      enumerable: false,
      get: () => {
        const selected = ((scope as JsonObject).state as JsonObject | undefined)?.selected as
          Record<string, ResolvedEntry[]> | undefined;
        return Object.values(selected ?? {})
          .flat()
          .filter((child) => child.parentKey === source.key)
          .map((child) => this.expose(child, scope));
      },
    });
    if (withLevel && this.levels.has(source.type)) {
      const entry = this.catalog.resolve(source);
      Object.defineProperty(target, "level", {
        configurable: true,
        enumerable: false,
        get: () => this.declaredLevel(entry, scope) ?? null,
      });
    }
    if (source.values) {
      let cache: JsonObject | undefined;
      Object.defineProperty(target, "values", {
        configurable: true,
        enumerable: false,
        get: () => {
          if (cache) return cache;
          cache = {};
          const selfScope = this.withRoot(scope, "self", target);
          for (const [name, expression] of Object.entries(source.values ?? {})) {
            Object.defineProperty(cache, name, {
              enumerable: true,
              get: () => {
                const result = evaluateExpression(expression, selfScope);
                return result.ok ? result.value : null;
              },
            });
          }
          return cache;
        },
      });
    }
  }

  /**
   * Progression facts of a `levelGains` field (`config.facts`): omitted when the value is null, or unchanged since
   * `previous`. @see FR-ruleset-character-builder — Web builder UI (Fields: levelGains)
   */
  private levelGainFacts(field: BuilderField, scope: object, page: PageRef): LevelGainFact[] {
    const declared = Array.isArray(field.config?.facts) ? (field.config.facts as RulesetLevelGainFact[]) : [];
    const scalar = (expression: unknown): number | string | undefined => {
      if (expression === undefined) return undefined;
      const result = evaluateExpression(expression, scope);
      return result.ok && (typeof result.value === "number" || typeof result.value === "string")
        ? result.value
        : undefined;
    };
    return declared.flatMap((fact) => {
      const value = scalar(fact.value);
      if (value === undefined) return [];
      const previous = scalar(fact.previous);
      if (fact.previous !== undefined && previous === value) return [];
      return [
        {
          id: fact.id,
          label: translate(fact.label, this.locale, page.repeat) ?? fact.id,
          format: fact.format,
          value,
          ...(previous !== undefined ? { previous } : {}),
        },
      ];
    });
  }

  /**
   * Features attached for the first time on a page and the entry of the `from` field selected for the first time
   * (e.g. a class taken in multiclass), for its `levelGains` fields, compared with the progress before the page.
   */
  private fillLevelGains(page: PageRef, context: BuilderContext, base: Progress, result: PassResult) {
    const fields = result.fields.filter((field) => field.type === "levelGains" && field.gains);
    if (!fields.length) return;
    const isNew = (entry: ResolvedEntry) => !base.applied.includes(entryId(entry));
    const scope = this.createScope({
      state: this.composeState(result.progress, page, result.pageEntries),
      context,
      repeat: page.repeat,
    });
    const selected = Object.values(result.progress.selected).flat();
    const byKey = new Map(selected.map((entry) => [entry.key, entry]));
    const childTypes = (this.input.ruleset.attachments ?? []).map((attachment) => attachment.childType);
    for (const evaluated of fields) {
      const declaration = page.step.fields.find((field) => field.id === evaluated.id);
      const configured = declaration?.config?.featureTypes;
      const types = new Set(
        Array.isArray(configured) ? configured.filter((type): type is string => typeof type === "string") : childTypes,
      );
      const fromEntries = declaration?.from ? [result.pageEntries.get(declaration.from) ?? []].flat() : [];
      const newEntries = fromEntries.filter((entry): entry is ResolvedEntry => Boolean(entry) && isNew(entry));
      const fromKeys = new Set(fromEntries.map((entry) => entry?.key));
      const features: OverviewFeature[] = selected
        .filter((entry) => types.has(entry.type) && isNew(entry))
        .map((entry, index) => ({ entry, index }))
        .sort((a, b) => (a.entry.level ?? 0) - (b.entry.level ?? 0) || a.index - b.index)
        .map(({ entry }) => {
          const parent = entry.parentKey ? byKey.get(entry.parentKey) : undefined;
          return {
            key: entry.key,
            type: entry.type,
            label: entry.label,
            ...(entry.description ? { description: entry.description } : {}),
            ...(entry.level !== undefined ? { level: entry.level } : {}),
            ...(parent && !fromKeys.has(parent.key) ? { via: parent.label } : {}),
          };
        });
      evaluated.gains = {
        entries: newEntries.map((entry) => ({
          entry,
          facts: this.optionFacts(
            entry,
            scope,
            result.progress.sources[entryId(entry)] ?? { field: declaration?.from ?? "" },
            "overview",
          ),
          features: [],
        })),
        features,
        facts: evaluated.gains?.facts ?? [],
      };
    }
  }

  /**
   * Blocks of an `entryOverview` page: each owner, then its chosen descendants that have their own overview facts
   * (e.g. the subrace of the race).
   */
  private overviewOwners(owners: ResolvedEntry[], work: Progress): ResolvedEntry[] {
    const factTypes = new Set((this.input.ruleset.entryFacts ?? []).flatMap((fact) => fact.types));
    const selected = Object.values(work.selected).flat();
    return owners.flatMap((owner) => [
      owner,
      ...selected.filter((entry) => entry.parentKey === owner.key && factTypes.has(entry.type)),
    ]);
  }

  /**
   * Every selected entry descending from `owner` (attached children, a subclass chosen through a grant and its own
   * features…), in level order, for an `entryOverview` page.
   */
  private overviewFeatures(owner: ResolvedEntry, work: Progress, scope: object, level?: number): OverviewFeature[] {
    // Features up to `level` (e.g. the target level, whose level pages come later): the owner and its chosen
    // descendants (a subclass picked through a grant) are previewed at that level.
    const preview = emptyProgress();
    const source = work.sources[entryId(owner)] ?? { field: "" };
    this.applyEntry(owner, preview, scope, source, level ?? 1);
    const descendants = (parent: ResolvedEntry): ResolvedEntry[] =>
      Object.values(work.selected)
        .flat()
        .filter((entry) => entry.parentKey === parent.key)
        .flatMap((entry) => [entry, ...descendants(entry)]);
    descendants(owner).forEach((entry) =>
      this.applyEntry(entry, preview, scope, work.sources[entryId(entry)] ?? source, level ?? 1),
    );
    const selected = Object.values(preview.selected).flat();
    const features: OverviewFeature[] = [];
    const seen = new Set<string>([entryId(owner)]);
    const visit = (parent: ResolvedEntry, via: string | undefined, depth: number) => {
      if (depth > MAX_GRANT_DEPTH) return;
      for (const child of selected.filter((entry) => entry.parentKey === parent.key)) {
        if (seen.has(entryId(child))) continue;
        seen.add(entryId(child));
        features.push({
          key: child.key,
          type: child.type,
          label: child.label,
          ...(child.description ? { description: child.description } : {}),
          ...(child.level !== undefined ? { level: child.level } : {}),
          ...(via ? { via } : {}),
        });
        visit(child, child.label, depth + 1);
      }
    };
    visit(owner, undefined, 0);
    return features
      .map((feature, index) => ({ feature, index }))
      .sort((a, b) => (a.feature.level ?? 0) - (b.feature.level ?? 0) || a.index - b.index)
      .map(({ feature }) => feature);
  }

  /** Option with its `values` evaluated and its `entryFacts`, for the field output. */
  private withValues(option: ResolvedEntry, scope: object, selection: SelectionSource): ResolvedEntry {
    const source = this.catalog.get(option.type, option.key);
    const facts = this.optionFacts(option, scope, selection, "details");
    const parent = option.parentKey ? this.catalog.byKey.get(option.parentKey) : undefined;
    const extra = {
      ...(facts.length ? { facts } : {}),
      ...(parent ? { section: this.catalog.resolve(parent).label } : {}),
    };
    if (!source?.values) return Object.keys(extra).length ? { ...option, ...extra } : option;
    const exposed = this.expose(option, scope);
    return { ...option, values: cloneJson({ ...(exposed.values as JsonObject) }), ...extra };
  }

  /**
   * `entryFacts` of an option, read from its preview: the entry applied alone on an empty state (its effects with
   * `self` as in a real selection from this field, then its attached children reached at the current level).
   */
  private optionFacts(option: ResolvedEntry, scope: object, selection: SelectionSource, place: EntryFactPlace) {
    const facts = (this.input.ruleset.entryFacts ?? []).filter(
      (fact) => fact.types.includes(option.type) && (fact.shownIn ?? ["details", "overview"]).includes(place),
    );
    if (!facts.length) return [];
    const preview = emptyProgress();
    this.applyEntry(option, preview, scope, selection, 1);
    const children = Object.values(preview.selected)
      .flat()
      .filter((entry) => entry.key !== option.key || entry.type !== option.type);
    return evaluateEntryFacts(facts, option, { state: preview.effects, children }, this.catalog, this.locale);
  }

  private selfScope(scope: object, entry: ResolvedEntry, source?: SelectionSource): object {
    return this.withRoot(scope, "self", this.expose(entry, scope, { ...(source ?? {}) }));
  }

  private withRoot(scope: object, root: string, value: unknown): object {
    const child = Object.create(scope) as JsonObject;
    child[root] = value;
    return child;
  }

  /** Applies effects; with a `label`, records it as a writer of the targets under a `breakdowns` path. */
  private applyEffects(effects: EntryEffect[], work: Progress, scope: object, label?: string) {
    for (const effect of effects) {
      if (effect.when !== undefined) {
        const when = evaluateExpression(effect.when, scope);
        if (!when.ok || !isTruthy(when.value)) continue;
      }
      if (applyEffect(work.effects, effect)) applyEffect(work.pageEffects, effect);
      if (label !== undefined && this.isBreakdownTarget(effect.target)) {
        work.contributions[effect.target] = [
          ...(work.contributions[effect.target] ?? []),
          { label, value: cloneJson(effect.value as JsonObject) },
        ];
      }
    }
  }

  /**
   * Options of a grant already acquired from another source: what the option would write is already there (a known
   * language, a skill mastered at this level or above), from the `breakdowns` writers recorded so far.
   */
  private acquiredOptions(grant: EntryGrant, options: ResolvedEntry[], work: Progress) {
    const acquired: Record<string, string[]> = {};
    for (const option of options) {
      const labels = replaceKeyPlaceholder(grant.effects ?? [], option.key).flatMap((effect) =>
        (work.contributions[effect.target] ?? [])
          .filter((contribution) =>
            Array.isArray(effect.value)
              ? Array.isArray(contribution.value) &&
                effect.value.some((key) => (contribution.value as unknown[]).includes(key))
              : typeof effect.value === "number"
                ? typeof contribution.value === "number" && contribution.value >= effect.value
                : contribution.value !== undefined && contribution.value !== null && contribution.value !== false,
          )
          .map((contribution) => contribution.label),
      );
      if (labels.length) acquired[option.key] = [...new Set(labels)];
    }
    return Object.keys(acquired).length ? { acquired } : {};
  }

  private isBreakdownTarget(target: string) {
    return (this.input.ruleset.breakdowns ?? []).some(
      (breakdown) => target === breakdown.path || target.startsWith(`${breakdown.path}.`),
    );
  }

  private rawAnswer(fieldId: string, page: PageRef): unknown {
    const answer = this.answers[fieldId];
    if (page.index === undefined) return answer;
    return isPlainObject(answer) ? answer[String(page.index)] : undefined;
  }

  /** Builder state: effects state plus the generic state built by the engine. */
  private composeState(
    progress: Progress,
    page?: PageRef,
    pageEntries?: Map<string, ResolvedEntry | ResolvedEntry[] | null>,
  ): JsonObject {
    const entries: JsonObject = {};
    for (const [fieldId, list] of Object.entries(progress.fieldEntries)) {
      const repeated = this.fieldSteps.get(fieldId)?.repeat !== undefined;
      entries[fieldId] = repeated ? list.map((item) => item.value) : (list[0]?.value ?? null);
    }
    if (page && pageEntries) {
      for (const field of page.step.fields) {
        if (page.step.repeat || pageEntries.has(field.id)) entries[field.id] = pageEntries.get(field.id) ?? null;
      }
    }
    // Effects are deep-copied; entries are copied shallowly (decorated per scope, their catalog data never mutated).
    const state: JsonObject = cloneJson(progress.effects);
    for (const counter of this.input.ruleset.counters ?? []) state[counter.id] = this.count(progress, counter.fields);
    return {
      ...state,
      entries: copyEntries(entries) as JsonObject,
      choices: copyEntries(progress.choices) as JsonObject,
      selected: copyEntries(progress.selected) as JsonObject,
      page: cloneJson(progress.pageEffects),
      spells: this.groupSpells(progress),
      labels: (buildLabels(progress.effects, this.catalog, this.locale) as JsonObject | undefined) ?? {},
    };
  }

  /** `state.spells`: chosen spells grouped by the `spellGroup` of their field (groups without spell are left out). */
  private groupSpells(progress: Progress): Record<string, unknown[]> {
    const groups: Record<string, unknown[]> = {};
    for (const picks of Object.values(progress.spellPicks)) {
      for (const { value } of picks) {
        if (value.spells.length) groups[value.group] = [...(groups[value.group] ?? []), ...value.spells];
      }
    }
    return groups;
  }

  /** Counter state: keys in order of first choice, occurrences per key. */
  private count(progress: Progress, fieldIds: string[]): JsonObject {
    const keys: string[] = [];
    const of: Record<string, number> = {};
    let total = 0;
    for (const fieldId of fieldIds) {
      for (const { value } of progress.fieldValues[fieldId] ?? []) {
        for (const key of Array.isArray(value) ? value : [value]) {
          if (typeof key !== "string") continue;
          if (of[key] === undefined) keys.push(key);
          of[key] = (of[key] ?? 0) + 1;
          total += 1;
        }
      }
    }
    return { keys, distinct: keys.length, total, of };
  }

  /** Element of a `from.path` collection: an entry key becomes the entry, an object with a `key` gets its `entry`. */
  private pathElement(element: unknown, scope: object): unknown {
    const key = typeof element === "string" ? element : isPlainObject(element) ? element.key : undefined;
    const entry = typeof key === "string" ? this.catalog.byKey.get(key) : undefined;
    if (!entry) return element;
    const exposed = this.expose(this.catalog.resolve(entry), scope);
    return typeof element === "string" ? exposed : { ...(element as JsonObject), entry: exposed };
  }

  /** `state.<collection id>`: one object per element, built from the `item` template. */
  private buildCollection(collection: RulesetCollection, scope: object, state: JsonObject): JsonObject[] {
    const selected = (state.selected ?? {}) as Record<string, JsonObject[]>;
    const source = collection.from.types
      ? collection.from.types.flatMap((type) => selected[type] ?? [])
      : getPath(state, collection.from.path ?? "");
    const list = Array.isArray(source) ? source : [];
    const items = collection.from.types ? list : list.map((element) => this.pathElement(element, scope));
    const built: { sortKey: unknown; value: JsonObject }[] = [];
    for (const item of items) {
      const itemScope = this.withRoot(scope, "item", item);
      if (collection.where !== undefined) {
        const where = evaluateExpression(collection.where, itemScope);
        if (!where.ok || !isTruthy(where.value)) continue;
      }
      const value: JsonObject = {};
      for (const [target, expression] of Object.entries(collection.item)) {
        const result = evaluateExpression(expression, itemScope);
        if (result.ok && result.value !== undefined && result.value !== null)
          setPath(value, target, cloneJson(result.value));
      }
      const sortKey = collection.sort === undefined ? undefined : evaluateExpression(collection.sort, itemScope);
      built.push({ sortKey: sortKey?.ok ? sortKey.value : undefined, value });
    }
    if (collection.sort !== undefined) {
      built.sort((a, b) => {
        if (a.sortKey === b.sortKey) return 0;
        if (a.sortKey === undefined || a.sortKey === null) return 1;
        if (b.sortKey === undefined || b.sortKey === null) return -1;
        return (a.sortKey as number | string) < (b.sortKey as number | string) ? -1 : 1;
      });
    }
    return built.map((item) => item.value);
  }

  /**
   * Data an expression reads: field values, formulas (lazy), `state`, `repeat`, `context`.
   * On its own page a field reads its current value; elsewhere a repeated field reads the array of its values.
   */
  private createScope(options: {
    state: JsonObject;
    context: BuilderContext;
    repeat?: Record<string, unknown>;
    page?: PageRef;
    pageValues?: Map<string, unknown>;
    previousValues?: Map<string, unknown>;
  }): object {
    const { state, context, repeat = {}, page, pageValues, previousValues } = options;
    const { key, version, data = {} } = this.input.ruleset;
    const scope: JsonObject = { state, repeat, context, ruleset: { key, version, data } };
    this.decorateStateEntries(state, scope);
    const building = new Set<string>();
    for (const collection of this.input.ruleset.collections ?? []) {
      let cache: JsonObject[] | undefined;
      Object.defineProperty(state, collection.id, {
        configurable: true,
        enumerable: false,
        get: () => {
          if (cache) return cache;
          if (building.has(collection.id)) return [];
          building.add(collection.id);
          cache = this.buildCollection(collection, scope, state);
          building.delete(collection.id);
          return cache;
        },
      });
    }
    const onPage = new Set(page?.step.fields.map((field) => field.id) ?? []);
    for (const fieldId of this.fieldSteps.keys()) {
      Object.defineProperty(scope, fieldId, {
        enumerable: true,
        get: () => {
          if (onPage.has(fieldId) && page) {
            if (pageValues?.has(fieldId)) return pageValues.get(fieldId);
            if (previousValues?.has(fieldId)) return previousValues.get(fieldId);
            return this.answerAsValue(fieldId, this.rawAnswer(fieldId, page));
          }
          return this.fieldValue(fieldId);
        },
      });
    }
    const memo = new Map<string, unknown>();
    const evaluating = new Set<string>();
    for (const formula of this.input.ruleset.formulas ?? []) {
      Object.defineProperty(scope, formula.id, {
        enumerable: true,
        get: () => {
          if (memo.has(formula.id)) return memo.get(formula.id);
          if (evaluating.has(formula.id)) return null;
          evaluating.add(formula.id);
          const result = evaluateExpression(formula.expression, scope);
          evaluating.delete(formula.id);
          const value = result.ok ? result.value : null;
          memo.set(formula.id, value);
          return value;
        },
      });
    }
    return scope;
  }

  /** Gives the entries of `state.entries`, `state.choices` and `state.selected` their lazy `values` and `level`. */
  private decorateStateEntries(state: JsonObject, scope: object) {
    const visit = (node: unknown) => {
      if (Array.isArray(node)) node.forEach(visit);
      else if (isPlainObject(node)) {
        if (typeof node.type === "string" && typeof node.key === "string") this.decorate(node, scope);
        else Object.values(node).forEach(visit);
      }
    };
    [state.entries, state.choices, state.selected].forEach(visit);
  }

  private fieldValue(fieldId: string): unknown {
    const repeated = this.fieldSteps.get(fieldId)?.repeat !== undefined;
    const recorded = this.progress.fieldValues[fieldId];
    if (recorded) return repeated ? recorded.map((item) => item.value) : (recorded[0]?.value ?? null);
    const answer = this.answers[fieldId];
    if (!repeated) return this.answerAsValue(fieldId, answer);
    if (!isPlainObject(answer)) return [];
    return Object.keys(answer)
      .sort((a, b) => Number(a) - Number(b))
      .map((index) => this.answerAsValue(fieldId, answer[index]));
  }

  /** Raw answer of a field not evaluated yet, in the shape of its value. */
  private answerAsValue(fieldId: string, answer: unknown): unknown {
    if (answer === undefined || answer === null) return null;
    const field = this.fieldSteps.get(fieldId)?.fields.find((candidate) => candidate.id === fieldId);
    if (field?.type !== "abilityAllocation" || !isPlainObject(answer)) return answer;
    const { method, scores } = answer as AbilityAllocationAnswer;
    return { method: method ?? null, ...(isPlainObject(scores) ? scores : {}) };
  }

  private addIssue(issue: BuilderIssue) {
    if (!this.issues.some((existing) => jsonEquals(existing, issue))) this.issues.push(issue);
  }
}

type IssueReporter = (
  fieldId: string,
  code: BuilderIssue["code"],
  severity: BuilderIssue["severity"],
  extra?: Partial<BuilderIssue>,
) => void;

type PassResult = {
  progress: Progress;
  pageValues: Map<string, unknown>;
  pageEntries: Map<string, ResolvedEntry | ResolvedEntry[] | null>;
  fields: EvaluatedField[];
  issues: BuilderIssue[];
};

/**
 * Evaluates the builder for the given answers: pages, fields, state, formulas, projected sheet and issues.
 * Never throws on ruleset data or answers.
 */
export function evaluateBuilder(input: BuilderInput): BuilderEvaluation {
  return new BuilderEngine(input).run();
}
