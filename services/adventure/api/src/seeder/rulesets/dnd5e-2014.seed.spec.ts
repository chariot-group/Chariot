import { join } from 'path';
import { SUPPORTED_LOCALES } from '@/common/constants/locale.constant';
import { CLASS } from '@/resources/character/player/constants/class.constant';
import {
  loadSeed,
  loadSeeds,
  seedContentHash,
  validateSeed,
} from '@/seeder/rulesets/ruleset-seed.loader';

/** @see FR-ruleset-character-builder — Seed `dnd5e-2014` */

const seed = loadSeed(join(__dirname, 'dnd5e-2014'));
const { ruleset, entries } = seed;

describe('FR-ruleset-character-builder — dnd5e-2014 seed', () => {
  it('nominal: the seed passes the DTO, integrity and cross-entry checks', () => {
    expect(validateSeed(seed)).toEqual([]);
    expect(ruleset).toMatchObject({
      key: 'dnd5e-2014',
      gameSystem: 'DND_5E',
      version: 40,
    });
  });

  it('guard: every label is translated in each supported locale, with the same placeholders', () => {
    const placeholders = (text: string) =>
      (text.match(/\{[^}]*\}/g) ?? []).sort();
    const errors: string[] = [];
    let labels = 0;
    const visit = (node: unknown, path: string) => {
      if (!node || typeof node !== 'object') return;
      const value = node as Record<string, unknown>;
      if (typeof value.en !== 'string' || typeof value.fr !== 'string') {
        for (const [key, child] of Object.entries(value))
          visit(child, `${path}.${key}`);
        return;
      }
      labels += 1;
      for (const locale of SUPPORTED_LOCALES) {
        const text = value[locale];
        if (typeof text !== 'string' || !text.trim())
          errors.push(`${path}: missing ${locale}`);
        else if (placeholders(text).join() !== placeholders(value.en).join())
          errors.push(`${path}: placeholders of ${locale}`);
      }
    };
    visit({ ruleset, entries }, 'seed');
    expect(labels).toBeGreaterThan(2000);
    expect(errors).toEqual([]);
  });

  it('FR-character-level-up-draft: sheetImport targets fields of the flow and catalog types', () => {
    const sheetImport = (ruleset.data as Record<string, any>).sheetImport;
    const fieldIds = new Set(
      ruleset.flow.steps.flatMap((step) =>
        step.fields.map((field) => field.id),
      ),
    );
    const types = new Set(entries.map((entry) => entry.type));
    for (const item of sheetImport.fields) {
      expect(fieldIds.has(item.field)).toBe(true);
      if (item.levelField) expect(fieldIds.has(item.levelField)).toBe(true);
      for (const type of item.types ?? []) expect(types.has(type)).toBe(true);
    }
    expect(fieldIds.has(sheetImport.abilities.field)).toBe(true);
  });

  it('FR-character-level-up-draft: only the classes block a level-up rebuilt from the sheet', () => {
    const sheetImport = (ruleset.data as Record<string, any>).sheetImport;
    const required = sheetImport.fields
      .filter((item: { required?: boolean }) => item.required)
      .map((item: { field: string }) => item.field);
    expect(required).toEqual(['class', 'secondClass']);
  });

  it('nominal: the alignments follow the conventional 3 × 3 table order, shown on three columns', () => {
    const alignments = entries.filter((entry) => entry.type === 'alignment');
    const ordered = [...alignments]
      .sort((a, b) => Number(a.data?.order) - Number(b.data?.order))
      .map((entry) => entry.key);
    expect(ordered).toEqual([
      'lawful-good',
      'neutral-good',
      'chaotic-good',
      'lawful-neutral',
      'true-neutral',
      'chaotic-neutral',
      'lawful-evil',
      'neutral-evil',
      'chaotic-evil',
    ]);
    const details = ruleset.flow.steps.find((step) => step.id === 'details');
    expect(
      details?.fields.find((field) => field.id === 'alignment')?.config,
    ).toMatchObject({ columns: 3 });
  });

  it('nominal: the Details page opens its « Identité » card with the optional photo', () => {
    const details = ruleset.flow.steps.find((step) => step.id === 'details');
    const avatar = details?.fields.find((field) => field.type === 'avatar');
    expect(avatar).toMatchObject({ id: 'avatar' });
    expect(avatar?.requiredWhen).toBeUndefined();
    expect(
      details?.cards?.find((card) => card.id === 'identity')?.fields[0],
    ).toBe('avatar');
  });

  it('nominal: the seed folder is discovered by the import loader', () => {
    expect(loadSeeds().map((s) => s.ruleset.key)).toContain('dnd5e-2014');
  });

  it('nominal: offers the 13 Chariot classes, each with subclasses and a starting pack', () => {
    const classes = entries.filter((e) => e.type === 'class');
    expect(classes.map((c) => c.data?.sheetName).sort()).toEqual(
      [...CLASS].sort(),
    );
    const missing = classes
      .filter(
        (c) =>
          !entries.some(
            (e) => e.type === 'subclass' && e.parentKey === c.key,
          ) ||
          !entries.some(
            (e) => e.type === 'equipment-pack' && e.parentKey === c.key,
          ),
      )
      .map((c) => c.key);
    expect(missing).toEqual([]);
  });

  it('edge: the content hash is stable and ignores the entry order', () => {
    const reversed = { ...seed, entries: [...entries].reverse() };
    expect(seedContentHash(reversed)).toBe(seedContentHash(seed));
  });

  it('failure guard: every subclass belongs to a class and has features', () => {
    const classKeys = new Set(
      entries.filter((e) => e.type === 'class').map((e) => e.key),
    );
    const broken = entries
      .filter((e) => e.type === 'subclass')
      .filter(
        (s) =>
          !classKeys.has(s.parentKey) ||
          !entries.some(
            (e) => e.type === 'subclass-feature' && e.parentKey === s.key,
          ),
      )
      .map((s) => s.key);
    expect(broken).toEqual([]);
  });

  it('failure guard: packs A and B stay in line with Choix manuel (same fixed items, given keys from its lines)', () => {
    type Grant = { id: string; kind?: string; from: { keys?: string[] } };
    const packs = entries.filter((e) => e.type === 'equipment-pack');
    const broken = packs
      .filter((e) => /-equipment-pack-[ab]$/.test(e.key))
      .flatMap((pack) => {
        const manual = packs.find(
          (e) =>
            e.parentKey === pack.parentKey &&
            !/-equipment-pack-[ab]$/.test(e.key),
        );
        if (!manual) return [`${pack.key}: no Choix manuel`];
        const lineKeys = new Set(
          ((manual.grants ?? []) as Grant[]).flatMap((g) => g.from.keys ?? []),
        );
        const problems: string[] = [];
        if (JSON.stringify(pack.effects) !== JSON.stringify(manual.effects)) {
          problems.push(`${pack.key}: fixed items differ`);
        }
        ((pack.grants ?? []) as Grant[])
          .filter((g) => g.kind === 'give')
          .flatMap((g) => g.from.keys ?? [])
          .filter((key) => !lineKeys.has(key))
          .forEach((key) =>
            problems.push(`${pack.key}: ${key} not offered manually`),
          );
        return problems;
      });
    expect(packs.filter((e) => e.key.endsWith('-pack-a'))).toHaveLength(13);
    expect(broken).toEqual([]);
  });

  it('failure guard: grants offered together by one entry have distinct labels (distinct choices, distinct regions)', () => {
    const duplicates = entries.flatMap((entry) => {
      const grants = (entry.grants ?? []) as {
        id: string;
        level?: number;
        when?: unknown;
        label?: { en: string };
      }[];
      const together = grants.filter((grant) => grant.when === undefined);
      return together
        .filter(
          (grant, i) =>
            together.findIndex(
              (other) =>
                other.level === grant.level &&
                other.label?.en === grant.label?.en,
            ) !== i,
        )
        .map((grant) => `${entry.key}/${grant.id}`);
    });
    expect(duplicates).toEqual([]);
  });

  it('failure: duplicated keys, unknown parents and grant targets are reported', () => {
    const broken = {
      ...seed,
      entries: [
        ...entries,
        { ...entries[0] },
        {
          type: 'subrace',
          key: 'orphan',
          parentKey: 'nope',
          label: { en: 'X' },
        },
        {
          type: 'race',
          key: 'ghost-race',
          label: { en: 'Ghost' },
          grants: [
            { id: 'g', kind: 'choose', count: 1, from: { type: 'ghost' } },
          ],
        },
      ],
    };
    const errors = validateSeed(broken);
    expect(errors).toEqual(
      expect.arrayContaining([
        `entry key "${entries[0].key}" is duplicated`,
        'subrace/orphan parentKey "nope" is unknown',
        'race/ghost-race grant "g" targets unknown type "ghost"',
      ]),
    );
  });

  it('failure: declarations naming an entry type absent from the seed are reported', () => {
    const errors = validateSeed({
      ...seed,
      ruleset: {
        ...seed.ruleset,
        levels: [{ type: 'ghost-class', expression: 1 }],
        attachments: [{ childType: 'ghost-feature', parentType: 'class' }],
        collections: [
          { id: 'ghosts', from: { types: ['ghost'] }, item: { name: 1 } },
        ],
        entryFacts: [
          {
            id: 'ghostFact',
            types: ['race'],
            label: { en: 'Ghost' },
            source: { path: 'speed' },
            format: 'keys',
            labelsFrom: 'ghost-label',
          },
          {
            id: 'badFormat',
            types: ['race'],
            label: { en: 'Bad' },
            source: { path: 'speed' },
            format: 'sparkles',
          },
        ],
      },
    });
    expect(errors).toEqual(
      expect.arrayContaining([
        'ruleset levels reference unknown entry type "ghost-class"',
        'ruleset attachments reference unknown entry type "ghost-feature"',
        'ruleset entryFacts reference unknown entry type "ghost-label"',
        expect.stringMatching(
          /^ruleset entryFacts\.1\.format: format must be one of/,
        ),
        'ruleset collections reference unknown entry type "ghost"',
      ]),
    );
  });

  it('failure: a ruleset data that is not an object is rejected', () => {
    const errors = validateSeed({
      ...seed,
      ruleset: { ...seed.ruleset, data: 'tables' as never },
    });
    expect(errors).toEqual(
      expect.arrayContaining([
        expect.stringContaining('data must be an object'),
      ]),
    );
  });

  it('failure: a state root nobody produces and an engine-only repeat value are reported', () => {
    const errors = validateSeed({
      ...seed,
      ruleset: {
        ...seed.ruleset,
        formulas: [
          ...(seed.ruleset.formulas ?? []),
          { id: 'ghostRead', expression: { var: 'state.classKeys' } },
          { id: 'ghostPage', expression: { var: 'state.page.nothing' } },
          { id: 'ghostRepeat', expression: { var: 'repeat.hitDie' } },
        ],
      },
    });
    expect(errors).toEqual([
      'seed reads "state.classKeys" but nothing produces it',
      'seed reads "state.page.nothing" but no effect produces "nothing"',
      'seed reads "repeat.hitDie" but the engine only provides repeat.index',
    ]);
  });
});
