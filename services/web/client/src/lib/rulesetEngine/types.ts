/**
 * Types of the generic character builder engine.
 * Shapes mirror the adventure service ruleset API (`services/adventure/api/src/resources/ruleset/`).
 *
 * @see FR-ruleset-character-builder — Builder engine
 */

export const RULESET_LOCALES = ["fr", "en", "es", "de", "pt", "it"] as const;
export type RulesetLocale = (typeof RULESET_LOCALES)[number];
export const RULESET_DEFAULT_LOCALE: RulesetLocale = "en";

/** Translated text stored in a ruleset (`en` mandatory). */
export type TranslatedText = Partial<Record<RulesetLocale, string>> & { en: string };

/** A JSON Logic expression or a literal value. */
export type Expression = unknown;

export type BuilderMode = "creation" | "levelUp";

export type FieldType =
  | "entitySelect"
  | "multiSelect"
  | "grantedChoices"
  | "abilityAllocation"
  | "number"
  | "text"
  | "computed"
  | "summary"
  | "spellSelect"
  | "entryOverview"
  | "masteryList"
  | "levelGains"
  /** Optional character photo: kept by the web client, never valued by the engine. */
  | "avatar"
  /** Yes / no answer shown as a labelled checkbox (e.g. « Multiclasser à ce niveau »). */
  | "checkbox";

export type AbilityAllocationMethod = "pointBuy" | "standardArray" | "roll";

export type EntrySource = { type: string; parentKey?: string };

export type SpellFilter = { className?: Expression; minLevel?: Expression; maxLevel?: Expression };

export type BuilderField = {
  id: string;
  type: FieldType;
  label: TranslatedText;
  help?: TranslatedText;
  /** Example shown in an empty `number` or `text` field, never a value. */
  placeholder?: TranslatedText;
  /** Character sheet field help shown next to the field title (FR-character-field-help). */
  sheetHelp?: string;
  source?: EntrySource;
  count?: Expression;
  from?: string;
  /** `grantedChoices` / `entryOverview` reading several select fields. */
  fromFields?: string[];
  methods?: AbilityAllocationMethod[];
  spellFilter?: SpellFilter;
  /** `spellSelect` only: group of the chosen spells in `state.spells` (default: evaluated `spellFilter.className`). */
  spellGroup?: Expression;
  locked?: boolean;
  formula?: Expression;
  visibleWhen?: Expression;
  requiredWhen?: Expression;
  default?: Expression;
  optionsFilter?: Expression;
  /** JSON Logic with `option`: the options failing it stay listed but disabled. */
  optionsEnabled?: Expression;
  /** Message of a failed `validation`, `{var:path}` tokens resolved. */
  validationMessage?: TranslatedText;
  validation?: Expression;
  config?: Record<string, unknown>;
};

export type BuilderStep = {
  id: string;
  order: number;
  title: TranslatedText;
  breadcrumb: TranslatedText;
  description?: TranslatedText;
  modes: BuilderMode[];
  visibleWhen?: Expression;
  repeat?: { from: Expression; to: Expression };
  fields: BuilderField[];
  /** Fields shown together in one titled card. */
  cards?: StepCard[];
  /** The page is not shown when its `grantedChoices` fields offer nothing (e.g. Class options). */
  hideWhenEmpty?: boolean;
};

export type StepCard = {
  id: string;
  title: TranslatedText;
  description?: TranslatedText;
  fields: string[];
  /**
   * Slot selects shown as one checkbox list, filled in slot order (the first checked option goes to the first slot);
   * each filled slot shows its `fields` under the list. Unchecking shifts the next slots' answers up.
   */
  selectSlots?: StepCardSelectSlot[];
};

/** Slot of a `selectSlots` card. @see FR-ruleset-character-builder — Multiclass in creation */
export type StepCardSelectSlot = { select: string; fields: string[] };

/** Slot of a `selectSlots` card once evaluated. */
export type EvaluatedSelectSlot = StepCardSelectSlot;

/** Card of a page with its texts in the user's locale. */
export type EvaluatedCard = {
  id: string;
  title: string;
  description?: string;
  fields: string[];
  selectSlots?: EvaluatedSelectSlot[];
};

export type RulesetFormula = { id: string; expression: Expression };
export type RulesetProjection = { source: Expression; target: string };

/** Level of a selected entry of `type`, evaluated with `self` = the entry. */
export type RulesetLevel = { type: string; expression: Expression };
/** Children of `childType` attached to a selected `parentType` entry (by `parentKey`). */
export type RulesetAttachment = { childType: string; parentType: string; when?: Expression };
/** Counts the values chosen across `fields`: `state.<id>` = `{ keys, distinct, total, of }`. */
export type RulesetCounter = { id: string; fields: string[] };
/** Builds `state.<id>`: one object per element; `item` maps dotted target paths to expressions. */
export type RulesetCollection = {
  id: string;
  from: { types?: string[]; path?: string };
  where?: Expression;
  sort?: Expression;
  item: Record<string, Expression>;
};

export type BuilderRuleset = {
  key: string;
  version: number;
  flow: { steps: BuilderStep[] };
  formulas?: RulesetFormula[];
  projection?: RulesetProjection[];
  /** Static data, read as `ruleset.data.*`. */
  data?: Record<string, unknown>;
  levels?: RulesetLevel[];
  attachments?: RulesetAttachment[];
  counters?: RulesetCounter[];
  collections?: RulesetCollection[];
  /** Technical summary of an entry, shown in the option details. */
  entryFacts?: RulesetEntryFact[];
  /** State paths whose writers are recorded (sources of a bonus or a proficiency). */
  breakdowns?: { id: string; path: string }[];
};

/** One writer of a state path recorded by a `breakdowns` declaration: who (label) wrote what (value). */
export type StateSource = { label: string; value: unknown };

/** Entry of a `masteryList` field: its mastery level in the state and its sources. */
export type MasteryRow = { entry: ResolvedEntry; level: number; sources: string[] };

export type EntryFactFormat =
  "bonuses" | "keys" | "value" | "distance" | "keyDistances" | "die" | "labels" | "keyParams";

/**
 * One line of the technical summary of an entry: read from the entry preview (`path`), its `data`, or its attached
 * `children`, shown with `format`. @see FR-ruleset-character-builder — Declarative primitives (entryFacts)
 */
export type RulesetEntryFact = {
  id: string;
  types: string[];
  label: TranslatedText;
  source: { path?: string; data?: string; children?: string[] };
  format: EntryFactFormat;
  labelsFrom?: string;
  /** Where the fact is shown: option details (ⓘ) and/or the `entryOverview` page (default both). */
  shownIn?: EntryFactPlace[];
  valueLabels?: Record<string, TranslatedText>;
};

export type EntryFactPlace = "details" | "overview";

/** Feature (attached child, at any depth) listed by an `entryOverview` page. */
export type OverviewFeature = {
  key: string;
  type: string;
  label: string;
  description?: string;
  level?: number;
  /** Label of the intermediate parent (e.g. the subclass of a subclass feature). */
  via?: string;
};

/** What a chosen entry implies, shown by an `entryOverview` field. */
export type EntryOverview = { entry: ResolvedEntry; facts: EntryFact[]; features: OverviewFeature[] };

/** Display format of a `levelGains` progression fact: plain value, hit die (« d10 ») or signed bonus (« +3 »). */
export type LevelGainFactFormat = "value" | "die" | "bonus";

/** Progression fact of a `levelGains` field, as declared in `config.facts`. */
export type RulesetLevelGainFact = {
  id: string;
  label: TranslatedText;
  format: LevelGainFactFormat;
  value: Expression;
  previous?: Expression;
};

/** Evaluated progression fact: shown « previous → value » when `previous` is set. */
export type LevelGainFact = {
  id: string;
  label: string;
  format: LevelGainFactFormat;
  value: number | string;
  previous?: number | string;
};

/**
 * What a level page brings (`levelGains`): features attached for the first time on the page, the entry of the `from`
 * field when it is selected for the first time (a new class), and the progression facts that change.
 */
export type LevelGains = { entries: EntryOverview[]; features: OverviewFeature[]; facts: LevelGainFact[] };

/** Evaluated fact: `label` names the line; each item has a text (`label`) and/or a number (`value`, feet for distances). */
export type EntryFact = {
  id: string;
  label: string;
  format: EntryFactFormat;
  /** `sheetKey` of the catalog entry behind an item (e.g. a skill), so the UI can show its sheet icon. */
  items: {
    label?: string;
    value?: number;
    sheetKey?: string;
    /** `keyParams`: a range in feet (« Lancer (6 m/18 m) ») or another parameter (« Polyvalente (1d10) »). */
    range?: [number, number];
    detail?: string;
  }[];
};

export type EffectOp = "add" | "set" | "grant" | "remove" | "max";

export type EntryEffect = { op: EffectOp; target: string; value?: unknown; when?: Expression };

export type EntryGrant = {
  id: string;
  /**
   * `choose`: the player picks `count` options; `give`: every option of `from.keys` is given, no choice card, `count`
   * ignored. @see FR-ruleset-character-builder — Collection ruleset_entries (grants)
   */
  kind: "choose" | "give";
  /** Name of the choice for the player (e.g. « Sous-race »). */
  label?: TranslatedText;
  /** What the choice is and what it implies. */
  description?: TranslatedText;
  /** Suggested option keys, or JSON Logic giving them. */
  default?: Expression;
  from: { type: string; parentKey?: string; keys?: string[] };
  count: Expression;
  level?: number;
  when?: Expression;
  /**
   * JSON Logic with `option`: only the options passing it are offered, evaluated on the state as it was when the grant
   * is offered (never the effects of its own choices). @see FR-ruleset-character-builder — Builder engine (Grant optionsFilter)
   */
  optionsFilter?: Expression;
  effects?: EntryEffect[];
};

export type RulesetEntry = {
  type: string;
  key: string;
  parentKey?: string;
  label: TranslatedText;
  description?: TranslatedText;
  /** `null` from the API when the entry has no level (normalized away by the catalog). */
  level?: number | null;
  tags?: string[];
  data?: Record<string, unknown>;
  /** Named expressions evaluated with `self` = the entry. */
  values?: Record<string, Expression>;
  effects?: EntryEffect[];
  grants?: EntryGrant[];
};

/** Entry as seen by expressions and the UI: texts resolved in the user's locale. */
export type ResolvedEntry = {
  type: string;
  key: string;
  parentKey?: string;
  label: string;
  description?: string;
  level?: number;
  tags: string[];
  data: Record<string, unknown>;
  /** Evaluated `values` (options shown in the field output only). */
  values?: Record<string, unknown>;
  /**
   * Label of the catalog entry named by `parentKey` (e.g. « Outils d'artisan » for a tool): the option section in a
   * choice list (options shown in the field output only). @see FR-ruleset-character-builder — Option sections
   */
  section?: string;
  /** Technical summary (options shown in the field output only, when the ruleset declares `entryFacts`). */
  facts?: EntryFact[];
  /** Text under the option label (`config.optionHint`, a data path, e.g. a multiclass prerequisite). */
  hint?: string;
  /** Line computed for the character under the option label (`config.optionSummaries`, e.g. a weapon damage). */
  summary?: string;
  /** The option is listed but cannot be chosen (`optionsEnabled`), with why (`config.disabledReason`). */
  disabled?: boolean;
  disabledReason?: string;
  /** The option is selectable but not advised (`config.optionsEnabledSeverity: "warning"`), with why. */
  warning?: string;
};

/** One answer per field id; a field of a repeated step holds `{ [repeatIndex]: value }`. */
export type BuilderAnswers = Record<string, unknown>;

/** Answer of a `grantedChoices` field: chosen option keys per grant id. */
export type GrantedChoicesAnswer = Record<string, string[]>;

/** Answer of an `abilityAllocation` field. */
export type AbilityAllocationAnswer = {
  method?: AbilityAllocationMethod;
  /** Scores of the active method (the ones in effect). */
  scores?: Record<string, number | null>;
  /** Scores entered with each method, kept when switching tab (the active one mirrors `scores`). */
  byMethod?: Partial<Record<AbilityAllocationMethod, Record<string, number | null>>>;
};

/** Spell picked in a `spellSelect` field, from the Codex or entered manually. */
export type SpellChoice = { source: "codex" | "manual"; name: string; level: number; codexId?: string } & Record<
  string,
  unknown
>;

export type BuilderContext = {
  mode: BuilderMode;
  locale: RulesetLocale;
  /** Level of the character before a level-up (`levelUp` mode). */
  currentLevel?: number;
  /** Level reached at the end of the level-up (`levelUp` mode). */
  targetLevel?: number;
};

export type BuilderInput = {
  ruleset: BuilderRuleset;
  entries: RulesetEntry[];
  answers: BuilderAnswers;
  context: BuilderContext;
  /** `levelUp` mode: answers saved when the character was created or last levelled up. */
  savedAnswers?: BuilderAnswers;
};

export type IssueSeverity = "error" | "warning";

export type IssueCode =
  | "required"
  | "validation-failed"
  | "unknown-entry"
  | "answer-dropped"
  | "invalid-value"
  | "expression-error"
  | "unstable-state"
  | "invalid-repeat"
  | "count-not-reached"
  | "count-exceeded"
  | "allocation-incomplete"
  | "allocation-method"
  | "point-buy-budget"
  | "point-buy-range"
  | "standard-array-mismatch"
  | "roll-range";

export type BuilderIssue = {
  code: IssueCode;
  severity: IssueSeverity;
  stepId?: string;
  fieldId?: string;
  formulaId?: string;
  /** Repetition index of the page, for a field of a repeated step. */
  index?: number;
  grantId?: string;
  message?: string;
};

export type EvaluatedGrant = {
  /** Unique on the page: the chain of choices that offers the grant (the same grant id can be offered twice). */
  key: string;
  id: string;
  /** Grant label in the user's locale. */
  label?: string;
  /** Grant description in the user's locale. */
  description?: string;
  /** The chosen options are the suggestion (no answer yet). */
  suggested: boolean;
  ownerKey: string;
  ownerLabel: string;
  /** Entry type of the options (`from.type`, e.g. `skill`). */
  fromType: string;
  /** Effects applied per chosen option, `{key}` not replaced. */
  effects: EntryEffect[];
  /** Options already acquired from another source (option key → source labels): shown chosen and locked. */
  acquired?: Record<string, string[]>;
  options: ResolvedEntry[];
  expectedCount: number;
  chosen: string[];
};

export type EvaluatedField = {
  id: string;
  type: FieldType;
  label: string;
  help?: string;
  placeholder?: string;
  /** Character sheet field help id named by the ruleset (FR-character-field-help). */
  sheetHelp?: string;
  required: boolean;
  locked: boolean;
  /** Suggestion derived by the ruleset (`default` or `formula`). */
  suggestion: unknown;
  /** Answer if the player gave one, suggestion otherwise. */
  value: unknown;
  answered: boolean;
  options?: ResolvedEntry[];
  expectedCount?: number;
  count?: number;
  grants?: EvaluatedGrant[];
  spellFilter?: { className?: unknown; minLevel?: unknown; maxLevel?: unknown };
  methods?: AbilityAllocationMethod[];
  config?: Record<string, unknown>;
  /** `entryOverview`: one block per entry chosen in the `from` field. */
  overview?: EntryOverview[];
  /** `levelGains`: what the level page brings. */
  gains?: LevelGains;
  /** `masteryList`: every catalog entry of the configured type with its mastery level and sources. */
  masteries?: MasteryRow[];
};

export type EvaluatedPage = {
  /** `stepId` or `stepId:index` for a repeated step. */
  key: string;
  stepId: string;
  index?: number;
  title: string;
  breadcrumb: string;
  description?: string;
  fields: EvaluatedField[];
  cards: EvaluatedCard[];
  complete: boolean;
};

export type BuilderEvaluation = {
  pages: EvaluatedPage[];
  state: Record<string, unknown>;
  formulas: Record<string, unknown>;
  /** Partial `Player` sheet suggested by the projection. */
  sheet: Record<string, unknown>;
  issues: BuilderIssue[];
  /** Writers of each state target under a `breakdowns` path (e.g. `abilityBonuses.dexterity`). */
  sources: Record<string, StateSource[]>;
};
