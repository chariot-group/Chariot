import {
  GENERIC_STATE_KEYS,
  IDENTIFIER_PATTERN,
  LEVEL_GAIN_FACT_FORMATS,
  RESERVED_VAR_ROOTS,
} from '@/resources/ruleset/constants/ruleset.constant';
import {
  analyzeJsonLogic,
  varRoot,
} from '@/resources/ruleset/validation/json-logic.validator';

/**
 * Cross-field integrity of a ruleset and its entries (what DTO validation cannot see).
 * Every function returns error messages formatted `<path> <reason>`; empty when valid.
 * @see FR-ruleset-character-builder — Integrity
 */

type Expression = unknown;

type FieldLike = {
  id: string;
  type: string;
  source?: { type: string; parentKey?: string };
  count?: Expression;
  from?: string;
  fromFields?: string[];
  config?: Record<string, unknown>;
  methods?: string[];
  spellFilter?: {
    className?: Expression;
    minLevel?: Expression;
    maxLevel?: Expression;
  };
  formula?: Expression;
  placeholder?: unknown;
  visibleWhen?: Expression;
  requiredWhen?: Expression;
  default?: Expression;
  optionsFilter?: Expression;
  optionsEnabled?: Expression;
  validation?: Expression;
  spellGroup?: Expression;
};

type StepLike = {
  id: string;
  cards?: {
    id: string;
    fields: string[];
    selectSlots?: { select: string; fields: string[] }[];
  }[];
  visibleWhen?: Expression;
  repeat?: { from: Expression; to: Expression };
  fields?: FieldLike[];
};

export type RulesetLike = {
  flow?: { steps?: StepLike[] };
  formulas?: { id: string; expression: Expression }[];
  projection?: { source: Expression; target: string }[];
  data?: Record<string, unknown>;
  levels?: { type: string; expression: Expression }[];
  attachments?: { childType: string; parentType: string; when?: Expression }[];
  counters?: { id: string; fields: string[] }[];
  collections?: {
    id: string;
    from: { types?: string[]; path?: string };
    where?: Expression;
    sort?: Expression;
    item: Record<string, Expression>;
  }[];
  breakdowns?: { id: string; path: string }[];
  entryFacts?: {
    id: string;
    types: string[];
    label?: unknown;
    source: { path?: string; data?: string; children?: string[] };
    format: string;
    labelsFrom?: string;
    valueLabels?: Record<string, unknown>;
  }[];
};

type EffectLike = { target: string; when?: Expression };
type GrantLike = {
  id: string;
  kind?: string;
  from?: { keys?: string[] };
  count: Expression;
  default?: Expression;
  when?: Expression;
  optionsFilter?: Expression;
  effects?: EffectLike[];
};

export type RulesetEntryLike = {
  values?: Record<string, Expression>;
  effects?: EffectLike[];
  grants?: GrantLike[];
};

const FIELD_EXPRESSION_KEYS = [
  'count',
  'spellGroup',
  'formula',
  'visibleWhen',
  'requiredWhen',
  'default',
  'optionsFilter',
  'optionsEnabled',
  'validation',
] as const;

const SELECT_TYPES = ['entitySelect', 'multiSelect'];

/** Ids an expression may reference: field ids, formula ids and reserved roots. */
export function knownVarRoots(ruleset: RulesetLike): Set<string> {
  const roots = new Set<string>(RESERVED_VAR_ROOTS);
  for (const step of ruleset.flow?.steps ?? []) {
    for (const field of step.fields ?? []) roots.add(field.id);
  }
  for (const formula of ruleset.formulas ?? []) roots.add(formula.id);
  return roots;
}

function checkExpression(
  expression: Expression,
  path: string,
  roots: Set<string>,
  errors: string[],
): string[] {
  if (expression === undefined) return [];
  const { errors: syntax, vars } = analyzeJsonLogic(expression);
  syntax.forEach((e) => errors.push(`${path} ${e}`));
  const unresolved = vars.filter((v) => !roots.has(varRoot(v)));
  unresolved.forEach((v) =>
    errors.push(`${path} references unknown variable "${v}"`),
  );
  return vars;
}

const isTranslatedText = (value: unknown) =>
  typeof value === 'object' &&
  value !== null &&
  !Array.isArray(value) &&
  Object.keys(value).length > 0 &&
  Object.values(value).every((text) => typeof text === 'string');

/**
 * `config.optionSummaries[]` of a select or `grantedChoices` field: `{ types?, values?, texts[] }`, the values and
 * `when` expressions reading `option` (with `option.chosen`), the previous values as `values` and the formulas
 * before the page as `before`.
 * @see FR-ruleset-character-builder — Equipment page (Weapon choices)
 */
function checkOptionSummaries(
  config: unknown,
  path: string,
  roots: Set<string>,
  errors: string[],
) {
  if (!Array.isArray(config)) {
    errors.push(`${path} must be a list`);
    return;
  }
  const summaryRoots = new Set([...roots, 'values', 'before']);
  config.forEach((item: unknown, i) => {
    const at = `${path}[${i}]`;
    if (typeof item !== 'object' || item === null || Array.isArray(item)) {
      errors.push(`${at} must be an object`);
      return;
    }
    const { types, values, texts } = item as Record<string, unknown>;
    if (
      types !== undefined &&
      (!Array.isArray(types) || !types.every((t) => typeof t === 'string'))
    ) {
      errors.push(`${at}.types must be a list of entry types`);
    }
    if (values !== undefined) {
      if (
        typeof values !== 'object' ||
        values === null ||
        Array.isArray(values)
      ) {
        errors.push(`${at}.values must be an object of expressions`);
      } else {
        Object.entries(values).forEach(([name, expression]) =>
          checkExpression(
            expression as Expression,
            `${at}.values.${name}`,
            summaryRoots,
            errors,
          ),
        );
      }
    }
    if (!Array.isArray(texts) || !texts.length) {
      errors.push(`${at}.texts must be a non-empty list`);
      return;
    }
    texts.forEach((text: unknown, j) => {
      const record = (text ?? {}) as Record<string, unknown>;
      if (!isTranslatedText(record.text)) {
        errors.push(`${at}.texts[${j}].text must be a translated text`);
      }
      checkExpression(
        record.when as Expression,
        `${at}.texts[${j}].when`,
        summaryRoots,
        errors,
      );
    });
  });
}

function pushDuplicates(ids: string[], label: string, errors: string[]) {
  const seen = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) errors.push(`${label} "${id}" is duplicated`);
    seen.add(id);
  }
}

/** Formula ids involved in a reference cycle (formula → formula). */
function findFormulaCycles(deps: Map<string, string[]>): string[] {
  const state = new Map<string, 'visiting' | 'done'>();
  const cyclic = new Set<string>();

  const visit = (id: string, stack: string[]) => {
    if (state.get(id) === 'done') return;
    if (state.get(id) === 'visiting') {
      stack.slice(stack.indexOf(id)).forEach((c) => cyclic.add(c));
      return;
    }
    state.set(id, 'visiting');
    for (const dep of deps.get(id) ?? []) visit(dep, [...stack, id]);
    state.set(id, 'done');
  };

  [...deps.keys()].forEach((id) => visit(id, []));
  return [...cyclic];
}

export function validateRulesetIntegrity(ruleset: RulesetLike): string[] {
  const errors: string[] = [];
  const steps = ruleset.flow?.steps ?? [];
  const formulas = ruleset.formulas ?? [];
  const fields = steps.flatMap((s) => s.fields ?? []);
  const roots = knownVarRoots(ruleset);
  const fieldsById = new Map(fields.map((f) => [f.id, f]));

  pushDuplicates(
    steps.map((s) => s.id),
    'flow.steps id',
    errors,
  );
  pushDuplicates(
    [...fields.map((f) => f.id), ...formulas.map((f) => f.id)],
    'field/formula id',
    errors,
  );
  RESERVED_VAR_ROOTS.forEach((reserved) => {
    if (fieldsById.has(reserved) || formulas.some((f) => f.id === reserved)) {
      errors.push(`field/formula id "${reserved}" is reserved`);
    }
  });

  steps.forEach((step, si) => {
    const stepPath = `flow.steps[${si}]`;
    checkExpression(step.visibleWhen, `${stepPath}.visibleWhen`, roots, errors);
    if (step.repeat) {
      checkExpression(
        step.repeat.from,
        `${stepPath}.repeat.from`,
        roots,
        errors,
      );
      checkExpression(step.repeat.to, `${stepPath}.repeat.to`, roots, errors);
    }

    const stepFieldIds = new Set((step.fields ?? []).map((f) => f.id));
    pushDuplicates(
      (step.cards ?? []).map((card) => card.id),
      `${stepPath}.cards id`,
      errors,
    );
    pushDuplicates(
      (step.cards ?? []).flatMap((card) => card.fields),
      `${stepPath}.cards field`,
      errors,
    );
    (step.cards ?? []).forEach((card, ci) =>
      card.fields
        .filter((fieldId) => !stepFieldIds.has(fieldId))
        .forEach((fieldId) =>
          errors.push(
            `${stepPath}.cards[${ci}] references field "${fieldId}" outside the step`,
          ),
        ),
    );

    (step.cards ?? []).forEach((card, ci) =>
      checkSelectSlots(
        card,
        step.fields ?? [],
        `${stepPath}.cards[${ci}]`,
        errors,
      ),
    );

    (step.fields ?? []).forEach((field, fi) => {
      const path = `${stepPath}.fields[${fi}]`;
      FIELD_EXPRESSION_KEYS.forEach((key) =>
        checkExpression(field[key], `${path}.${key}`, roots, errors),
      );
      (['className', 'minLevel', 'maxLevel'] as const).forEach((key) =>
        checkExpression(
          field.spellFilter?.[key],
          `${path}.spellFilter.${key}`,
          roots,
          errors,
        ),
      );

      if (SELECT_TYPES.includes(field.type) && !field.source) {
        errors.push(`${path}.source is required for ${field.type}`);
      }
      if (field.type === 'multiSelect' && field.count === undefined) {
        errors.push(`${path}.count is required for multiSelect`);
      }
      if (field.spellGroup !== undefined && field.type !== 'spellSelect') {
        errors.push(`${path}.spellGroup is only allowed for spellSelect`);
      }
      if (
        field.placeholder !== undefined &&
        field.type !== 'number' &&
        field.type !== 'text'
      ) {
        errors.push(`${path}.placeholder is only allowed for number and text`);
      }
      // The builder photo is never required nor valued by the ruleset (FR-ruleset-character-builder — avatar).
      if (field.type === 'avatar') {
        for (const key of ['requiredWhen', 'default', 'validation'] as const) {
          if (field[key] !== undefined) {
            errors.push(`${path}.${key} is not allowed for avatar`);
          }
        }
      }
      if (field.type === 'computed' && field.formula === undefined) {
        errors.push(`${path}.formula is required for computed`);
      }
      if (field.type === 'abilityAllocation' && !field.methods?.length) {
        errors.push(`${path}.methods is required for abilityAllocation`);
      }
      // Options locked whatever `optionsEnabledSeverity`, with their translated reason (FR-ruleset-character-builder).
      if (
        field.config?.selectableWhen !== undefined ||
        field.config?.unselectableReason !== undefined
      ) {
        if (!SELECT_TYPES.includes(field.type)) {
          errors.push(
            `${path}.config.selectableWhen is only allowed for entitySelect and multiSelect`,
          );
        }
        checkExpression(
          field.config?.selectableWhen as Expression,
          `${path}.config.selectableWhen`,
          roots,
          errors,
        );
        if (
          field.config?.unselectableReason !== undefined &&
          !isTranslatedText(field.config.unselectableReason)
        ) {
          errors.push(
            `${path}.config.unselectableReason must be a translated text`,
          );
        }
      }
      if (field.config?.optionSummaries !== undefined) {
        checkOptionSummaries(
          field.config.optionSummaries,
          `${path}.config.optionSummaries`,
          roots,
          errors,
        );
      }
      if (field.type === 'grantedChoices' || field.type === 'entryOverview') {
        const sources = [
          ...(field.from ? [field.from] : []),
          ...(field.fromFields ?? []),
        ];
        if (!sources.length) {
          errors.push(`${path}.from is required for ${field.type}`);
        } else if (field.from && field.fromFields) {
          errors.push(`${path} must define either from or fromFields`);
        }
        sources.forEach((source) => {
          const target = fieldsById.get(source);
          if (!target) {
            errors.push(`${path}.from references unknown field "${source}"`);
          } else if (!SELECT_TYPES.includes(target.type)) {
            errors.push(
              `${path}.from must reference an entitySelect or multiSelect field`,
            );
          }
        });
        const optionTypes = field.config?.optionTypes;
        if (
          optionTypes !== undefined &&
          (!Array.isArray(optionTypes) ||
            !optionTypes.every((type) => typeof type === 'string'))
        ) {
          errors.push(
            `${path}.config.optionTypes must be a list of entry types`,
          );
        }
        for (const key of [
          'minGrantLevel',
          'level',
          'excludeOptionTypes',
        ] as const) {
          checkExpression(
            field.config?.[key],
            `${path}.config.${key}`,
            roots,
            errors,
          );
        }
      } else if (field.fromFields !== undefined) {
        errors.push(
          `${path}.fromFields is only allowed for grantedChoices and entryOverview`,
        );
      }
      if (field.type === 'levelGains') {
        checkLevelGains(field, path, fieldsById, roots, errors);
      }
      if (
        field.type === 'masteryList' &&
        (typeof field.config?.entryType !== 'string' ||
          typeof field.config?.path !== 'string')
      ) {
        errors.push(
          `${path}.config.entryType and config.path are required for masteryList`,
        );
      }
    });
  });

  const formulaIds = new Set(formulas.map((f) => f.id));
  const deps = new Map<string, string[]>();
  formulas.forEach((formula, i) => {
    const vars = checkExpression(
      formula.expression,
      `formulas[${i}].expression`,
      roots,
      errors,
    );
    deps.set(
      formula.id,
      vars.map(varRoot).filter((root) => formulaIds.has(root)),
    );
  });
  findFormulaCycles(deps).forEach((id) =>
    errors.push(`formulas "${id}" is part of a reference cycle`),
  );

  (ruleset.projection ?? []).forEach((p, i) =>
    checkExpression(p.source, `projection[${i}].source`, roots, errors),
  );

  validateDeclarations(ruleset, roots, fieldsById, errors);

  return errors;
}

const isValidStatePath = (path: string) =>
  path.split('.').every((segment) => segment !== '');

/** `levels`, `attachments`, `counters` and `collections`. @see FR-ruleset-character-builder — Declarative primitives */
function validateDeclarations(
  ruleset: RulesetLike,
  roots: Set<string>,
  fieldsById: Map<string, FieldLike>,
  errors: string[],
) {
  pushDuplicates(
    (ruleset.levels ?? []).map((l) => l.type),
    'levels type',
    errors,
  );
  (ruleset.levels ?? []).forEach((level, i) =>
    checkExpression(level.expression, `levels[${i}].expression`, roots, errors),
  );

  pushDuplicates(
    (ruleset.attachments ?? []).map((a) => `${a.childType} → ${a.parentType}`),
    'attachments',
    errors,
  );
  (ruleset.attachments ?? []).forEach((attachment, i) => {
    if (attachment.childType === attachment.parentType) {
      errors.push(`attachments[${i}] childType and parentType must differ`);
    }
    checkExpression(attachment.when, `attachments[${i}].when`, roots, errors);
  });

  const counters = ruleset.counters ?? [];
  const collections = ruleset.collections ?? [];
  const declarationIds = [
    ...counters.map((c) => c.id),
    ...collections.map((c) => c.id),
  ];
  pushDuplicates(declarationIds, 'counter/collection id', errors);
  declarationIds
    .filter((id) => (GENERIC_STATE_KEYS as readonly string[]).includes(id))
    .forEach((id) =>
      errors.push(`counter/collection id "${id}" is reserved by the engine`),
    );

  counters.forEach((counter, i) =>
    counter.fields.forEach((fieldId) => {
      const field = fieldsById.get(fieldId);
      if (!field) {
        errors.push(
          `counters[${i}].fields references unknown field "${fieldId}"`,
        );
      } else if (!SELECT_TYPES.includes(field.type)) {
        errors.push(
          `counters[${i}].fields "${fieldId}" must be an entitySelect or multiSelect field`,
        );
      }
    }),
  );

  validateEntryFacts(ruleset, errors);
  pushDuplicates(
    (ruleset.breakdowns ?? []).map((breakdown) => breakdown.id),
    'breakdowns id',
    errors,
  );
  (ruleset.breakdowns ?? []).forEach((breakdown, i) => {
    if (!isValidStatePath(breakdown.path)) {
      errors.push(
        `breakdowns[${i}].path "${breakdown.path}" is not a valid path`,
      );
    }
  });

  collections.forEach((collection, i) => {
    const path = `collections[${i}]`;
    const hasTypes = (collection.from?.types?.length ?? 0) > 0;
    const hasPath = collection.from?.path !== undefined;
    if (hasTypes === hasPath) {
      errors.push(`${path}.from must define either types or path`);
    }
    if (hasPath && !isValidStatePath(collection.from.path ?? '')) {
      errors.push(
        `${path}.from.path "${collection.from.path}" is not a valid path`,
      );
    }
    checkExpression(collection.where, `${path}.where`, roots, errors);
    checkExpression(collection.sort, `${path}.sort`, roots, errors);
    const targets = Object.keys(collection.item ?? {});
    if (!targets.length)
      errors.push(`${path}.item must define at least one target`);
    targets.forEach((target) => {
      if (!isValidStatePath(target)) {
        errors.push(`${path}.item target "${target}" is not a valid path`);
      }
      checkExpression(
        collection.item[target],
        `${path}.item.${target}`,
        roots,
        errors,
      );
    });
  });
}

/** Expressions of an entry may reference the fields and formulas of its ruleset. */
export function validateEntryIntegrity(
  entry: RulesetEntryLike,
  ruleset: RulesetLike,
): string[] {
  const errors: string[] = [];
  const roots = knownVarRoots(ruleset);

  Object.entries(entry.values ?? {}).forEach(([name, expression]) => {
    if (!IDENTIFIER_PATTERN.test(name)) {
      errors.push(`values "${name}" is not a valid identifier`);
    }
    checkExpression(expression, `values.${name}`, roots, errors);
  });
  (entry.effects ?? []).forEach((effect, i) =>
    checkExpression(effect.when, `effects[${i}].when`, roots, errors),
  );
  pushDuplicates(
    (entry.grants ?? []).map((g) => g.id),
    'grants id',
    errors,
  );
  (entry.grants ?? []).forEach((grant, i) => {
    // A `give` grant gives a known list, never a whole type (FR-ruleset-character-builder — grants).
    if (grant.kind === 'give' && !grant.from?.keys?.length) {
      errors.push(`grants[${i}] of kind "give" requires from.keys`);
    }
    checkExpression(grant.count, `grants[${i}].count`, roots, errors);
    checkExpression(grant.default, `grants[${i}].default`, roots, errors);
    checkExpression(grant.when, `grants[${i}].when`, roots, errors);
    checkExpression(
      grant.optionsFilter,
      `grants[${i}].optionsFilter`,
      roots,
      errors,
    );
    (grant.effects ?? []).forEach((effect, j) =>
      checkExpression(
        effect.when,
        `grants[${i}].effects[${j}].when`,
        roots,
        errors,
      ),
    );
  });

  return errors;
}

/**
 * `entryFacts`: unique ids, exactly one source, a children source shown as `labels` (and only it).
 * Entry types (`types`, `labelsFrom`, `source.children`) are checked against the entries by the seed loader.
 * @see FR-ruleset-character-builder — Declarative primitives (entryFacts)
 */
function validateEntryFacts(ruleset: RulesetLike, errors: string[]) {
  const facts = ruleset.entryFacts ?? [];
  pushDuplicates(
    facts.map((fact) => fact.id),
    'entryFacts id',
    errors,
  );
  facts.forEach((fact, i) => {
    const path = `entryFacts[${i}]`;
    const sources = [
      fact.source?.path,
      fact.source?.data,
      fact.source?.children,
    ].filter((source) => source !== undefined);
    if (sources.length !== 1) {
      errors.push(
        `${path}.source must define exactly one of path, data or children`,
      );
    }
    for (const key of ['path', 'data'] as const) {
      const value = fact.source?.[key];
      if (value !== undefined && !isValidStatePath(value)) {
        errors.push(`${path}.source.${key} "${value}" is not a valid path`);
      }
    }
    if ((fact.source?.children !== undefined) !== (fact.format === 'labels')) {
      errors.push(
        `${path}.format labels goes with a children source, and only with it`,
      );
    }
  });
}

/**
 * A `selectSlots` card: every slot select is an `entitySelect` of the card, every slot field belongs to the card, no
 * field is in two slots and every slot has as many fields (unchecking shifts the answers slot by slot).
 * @see FR-ruleset-character-builder — Multiclass in creation
 */
/**
 * `levelGains`: optional `from` select field, `config.featureTypes` entry types, `config.facts[]` progression facts
 * (`{ id, label, format, value, previous? }`). @see FR-ruleset-character-builder — Web builder UI (levelGains)
 */
function checkLevelGains(
  field: FieldLike,
  path: string,
  fieldsById: Map<string, FieldLike>,
  roots: Set<string>,
  errors: string[],
) {
  if (field.from !== undefined) {
    const target = fieldsById.get(field.from);
    if (!target || !SELECT_TYPES.includes(target.type)) {
      errors.push(
        `${path}.from must reference an entitySelect or multiSelect field`,
      );
    }
  }
  const featureTypes = field.config?.featureTypes;
  if (
    featureTypes !== undefined &&
    (!Array.isArray(featureTypes) ||
      !featureTypes.every((type) => typeof type === 'string'))
  ) {
    errors.push(`${path}.config.featureTypes must be a list of entry types`);
  }
  const facts = field.config?.facts;
  if (facts === undefined) return;
  if (!Array.isArray(facts)) {
    errors.push(`${path}.config.facts must be a list`);
    return;
  }
  facts.forEach((fact: unknown, index) => {
    const factPath = `${path}.config.facts[${index}]`;
    const record = (fact && typeof fact === 'object' ? fact : {}) as Record<
      string,
      unknown
    >;
    if (typeof record.id !== 'string' || !record.id) {
      errors.push(`${factPath}.id is required`);
    }
    if (!record.label || typeof record.label !== 'object') {
      errors.push(`${factPath}.label is required`);
    }
    if (
      !(LEVEL_GAIN_FACT_FORMATS as readonly unknown[]).includes(record.format)
    ) {
      errors.push(
        `${factPath}.format must be one of ${LEVEL_GAIN_FACT_FORMATS.join(', ')}`,
      );
    }
    if (record.value === undefined) {
      errors.push(`${factPath}.value is required`);
    }
    checkExpression(record.value, `${factPath}.value`, roots, errors);
    checkExpression(record.previous, `${factPath}.previous`, roots, errors);
  });
}

function checkSelectSlots(
  card: {
    fields: string[];
    selectSlots?: { select: string; fields: string[] }[];
  },
  stepFields: FieldLike[],
  path: string,
  errors: string[],
) {
  const slots = card.selectSlots;
  if (!slots) return;
  if (slots.length < 2)
    errors.push(`${path}.selectSlots needs at least two slots`);
  const slotFieldIds = slots.flatMap((slot) => [slot.select, ...slot.fields]);
  pushDuplicates(slotFieldIds, `${path}.selectSlots field`, errors);
  slotFieldIds
    .filter((fieldId) => !card.fields.includes(fieldId))
    .forEach((fieldId) =>
      errors.push(
        `${path}.selectSlots references field "${fieldId}" outside the card`,
      ),
    );
  slots.forEach((slot, si) => {
    const select = stepFields.find((field) => field.id === slot.select);
    if (select && select.type !== 'entitySelect') {
      errors.push(
        `${path}.selectSlots[${si}].select "${slot.select}" must be an entitySelect`,
      );
    }
    if (slot.fields.length !== slots[0].fields.length) {
      errors.push(
        `${path}.selectSlots[${si}] must have as many fields as the first slot`,
      );
    }
  });
}
