import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  ValidateNested,
} from 'class-validator';
import {
  ABILITY_ALLOCATION_METHODS,
  AbilityAllocationMethod,
  BUILDER_MODES,
  BuilderMode,
  ENTRY_FACT_FORMATS,
  ENTRY_FACT_PLACES,
  EntryFactFormat,
  EntryFactPlace,
  FIELD_TYPES,
  FieldType,
  IDENTIFIER_PATTERN,
  KEBAB_CASE_PATTERN,
} from '@/resources/ruleset/constants/ruleset.constant';
import { TranslatedLabel } from '@/resources/ruleset/schemas/sub/translated-label.schema';
import {
  IsJsonLogic,
  IsTranslatedLabel,
} from '@/resources/ruleset/validation/validators.decorator';

/** @see FR-ruleset-character-builder — rulesets collection */

export class EntrySourceDto {
  @ApiProperty({ example: 'race' })
  @Matches(KEBAB_CASE_PATTERN)
  readonly type: string;

  @ApiPropertyOptional({ example: 'elf' })
  @IsOptional()
  @Matches(KEBAB_CASE_PATTERN)
  readonly parentKey?: string;
}

export class SpellFilterDto {
  @ApiPropertyOptional({ description: 'JSON Logic' })
  @IsOptional()
  @IsJsonLogic()
  readonly className?: unknown;

  @ApiPropertyOptional({ description: 'JSON Logic or number' })
  @IsOptional()
  @IsJsonLogic()
  readonly minLevel?: unknown;

  @ApiPropertyOptional({ description: 'JSON Logic or number' })
  @IsOptional()
  @IsJsonLogic()
  readonly maxLevel?: unknown;
}

export class BuilderFieldDto {
  @ApiProperty({ example: 'race' })
  @Matches(IDENTIFIER_PATTERN)
  readonly id: string;

  @ApiProperty({ enum: FIELD_TYPES })
  @IsIn(FIELD_TYPES)
  readonly type: FieldType;

  @ApiProperty({ type: TranslatedLabel })
  @IsTranslatedLabel()
  readonly label: TranslatedLabel;

  @ApiPropertyOptional({ type: TranslatedLabel })
  @IsOptional()
  @IsTranslatedLabel()
  readonly help?: TranslatedLabel;

  @ApiPropertyOptional({
    type: TranslatedLabel,
    description: 'Example shown in an empty number or text field',
  })
  @IsOptional()
  @IsTranslatedLabel()
  readonly placeholder?: TranslatedLabel;

  @ApiPropertyOptional({
    description:
      'Id of the character sheet field help shown next to the field title (FR-character-field-help)',
    example: 'alignment',
  })
  @IsOptional()
  @IsString()
  @Matches(/^[A-Za-z]+$/, { message: 'sheetHelp must be a plain identifier' })
  readonly sheetHelp?: string;

  @ApiPropertyOptional({ type: EntrySourceDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => EntrySourceDto)
  readonly source?: EntrySourceDto;

  @ApiPropertyOptional({ description: 'JSON Logic or number' })
  @IsOptional()
  @IsJsonLogic()
  readonly count?: unknown;

  @ApiPropertyOptional({ example: 'race' })
  @IsOptional()
  @Matches(IDENTIFIER_PATTERN)
  readonly from?: string;

  @ApiPropertyOptional({
    example: ['race', 'class', 'background'],
    description: 'grantedChoices / entryOverview: several select fields',
  })
  @IsOptional()
  @IsArray()
  @ArrayNotEmpty()
  @Matches(IDENTIFIER_PATTERN, { each: true })
  readonly fromFields?: string[];

  @ApiPropertyOptional({ enum: ABILITY_ALLOCATION_METHODS, isArray: true })
  @IsOptional()
  @IsArray()
  @IsIn(ABILITY_ALLOCATION_METHODS, { each: true })
  readonly methods?: AbilityAllocationMethod[];

  @ApiPropertyOptional({ type: SpellFilterDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => SpellFilterDto)
  readonly spellFilter?: SpellFilterDto;

  @ApiPropertyOptional({
    description:
      'spellSelect only — JSON Logic group of the chosen spells (`state.spells.<group>`), default: spellFilter.className',
    example: { var: 'class' },
  })
  @IsOptional()
  @IsJsonLogic()
  readonly spellGroup?: unknown;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  readonly locked?: boolean;

  @ApiPropertyOptional({ description: 'JSON Logic' })
  @IsOptional()
  @IsJsonLogic()
  readonly formula?: unknown;

  @ApiPropertyOptional({ description: 'JSON Logic' })
  @IsOptional()
  @IsJsonLogic()
  readonly visibleWhen?: unknown;

  @ApiPropertyOptional({ description: 'JSON Logic' })
  @IsOptional()
  @IsJsonLogic()
  readonly requiredWhen?: unknown;

  @ApiPropertyOptional({ description: 'JSON Logic' })
  @IsOptional()
  @IsJsonLogic()
  readonly default?: unknown;

  @ApiPropertyOptional({ description: 'JSON Logic' })
  @IsOptional()
  @IsJsonLogic()
  readonly optionsFilter?: unknown;

  @ApiPropertyOptional({
    description:
      'JSON Logic with `option`: options failing it are shown disabled',
  })
  @IsOptional()
  @IsJsonLogic()
  readonly optionsEnabled?: unknown;

  @ApiPropertyOptional({
    type: TranslatedLabel,
    description: 'Message of a failed validation, `{var:path}` tokens resolved',
  })
  @IsOptional()
  @IsTranslatedLabel()
  readonly validationMessage?: TranslatedLabel;

  @ApiPropertyOptional({ description: 'JSON Logic' })
  @IsOptional()
  @IsJsonLogic()
  readonly validation?: unknown;

  @ApiPropertyOptional({ description: 'Type-specific parameters' })
  @IsOptional()
  @IsObject()
  readonly config?: Record<string, unknown>;
}

export class StepRepeatDto {
  @ApiProperty({ description: 'JSON Logic or number' })
  @IsJsonLogic()
  readonly from: unknown;

  @ApiProperty({ description: 'JSON Logic or number' })
  @IsJsonLogic()
  readonly to: unknown;
}

/**
 * Slot of a `selectSlots` card: a select field and the fields shown under its option once chosen.
 * @see FR-ruleset-character-builder — Multiclass in creation
 */
export class StepCardSelectSlotDto {
  @ApiProperty({ example: 'class' })
  @Matches(IDENTIFIER_PATTERN)
  readonly select: string;

  @ApiProperty({ example: ['classLevels'] })
  @IsArray()
  @Matches(IDENTIFIER_PATTERN, { each: true })
  readonly fields: string[];
}

/** Card grouping fields of a step under one title. @see FR-ruleset-character-builder — Flow */
export class StepCardDto {
  @ApiProperty({ example: 'identity' })
  @Matches(IDENTIFIER_PATTERN)
  readonly id: string;

  @ApiProperty({ type: TranslatedLabel })
  @IsTranslatedLabel()
  readonly title: TranslatedLabel;

  @ApiPropertyOptional({ type: TranslatedLabel })
  @IsOptional()
  @IsTranslatedLabel()
  readonly description?: TranslatedLabel;

  @ApiProperty({ example: ['firstname', 'lastname'] })
  @IsArray()
  @ArrayNotEmpty()
  @Matches(IDENTIFIER_PATTERN, { each: true })
  readonly fields: string[];

  @ApiPropertyOptional({
    type: () => [StepCardSelectSlotDto],
    description:
      'Slot selects shown as one checkbox list, filled in slot order; each filled slot shows its fields',
  })
  @IsOptional()
  @IsArray()
  @ArrayMinSize(2)
  @ValidateNested({ each: true })
  @Type(() => StepCardSelectSlotDto)
  readonly selectSlots?: StepCardSelectSlotDto[];
}

export class BuilderStepDto {
  @ApiProperty({ example: 'race' })
  @Matches(IDENTIFIER_PATTERN)
  readonly id: string;

  @ApiProperty({ example: 1 })
  @IsInt()
  readonly order: number;

  @ApiProperty({ type: TranslatedLabel })
  @IsTranslatedLabel()
  readonly title: TranslatedLabel;

  @ApiProperty({ type: TranslatedLabel })
  @IsTranslatedLabel()
  readonly breadcrumb: TranslatedLabel;

  @ApiPropertyOptional({ type: TranslatedLabel })
  @IsOptional()
  @IsTranslatedLabel()
  readonly description?: TranslatedLabel;

  @ApiProperty({ enum: BUILDER_MODES, isArray: true })
  @IsArray()
  @ArrayNotEmpty()
  @IsIn(BUILDER_MODES, { each: true })
  readonly modes: BuilderMode[];

  @ApiPropertyOptional({ description: 'JSON Logic' })
  @IsOptional()
  @IsJsonLogic()
  readonly visibleWhen?: unknown;

  @ApiPropertyOptional({ type: StepRepeatDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => StepRepeatDto)
  readonly repeat?: StepRepeatDto;

  @ApiPropertyOptional({ type: [StepCardDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => StepCardDto)
  readonly cards?: StepCardDto[];

  @ApiPropertyOptional({
    description: 'Hide the page when its grantedChoices fields offer nothing',
  })
  @IsOptional()
  @IsBoolean()
  readonly hideWhenEmpty?: boolean;

  @ApiProperty({ type: [BuilderFieldDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BuilderFieldDto)
  readonly fields: BuilderFieldDto[];
}

export class RulesetFlowDto {
  @ApiProperty({ type: [BuilderStepDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BuilderStepDto)
  readonly steps: BuilderStepDto[];
}

export class RulesetFormulaDto {
  @ApiProperty({ example: 'dexModifier' })
  @Matches(IDENTIFIER_PATTERN)
  readonly id: string;

  @ApiProperty({ description: 'JSON Logic' })
  @IsJsonLogic()
  readonly expression: unknown;
}

export class RulesetProjectionDto {
  @ApiProperty({ description: 'JSON Logic' })
  @IsJsonLogic()
  readonly source: unknown;

  @ApiProperty({ example: 'stats.abilityScores.dex' })
  @IsString()
  @IsNotEmpty()
  readonly target: string;
}

/** Level of a selected entry of the given type. @see FR-ruleset-character-builder — Declarative primitives */
export class RulesetLevelDto {
  @ApiProperty({ example: 'class' })
  @Matches(KEBAB_CASE_PATTERN)
  readonly type: string;

  @ApiProperty({
    description: 'JSON Logic, evaluated with `self` = the entry',
    example: { var: [{ cat: ['state.classes.of.', { var: 'self.key' }] }, 0] },
  })
  @IsJsonLogic()
  readonly expression: unknown;
}

/** Children of `childType` attached to a selected `parentType` entry (by `parentKey`). */
export class RulesetAttachmentDto {
  @ApiProperty({ example: 'class-feature' })
  @Matches(KEBAB_CASE_PATTERN)
  readonly childType: string;

  @ApiProperty({ example: 'class' })
  @Matches(KEBAB_CASE_PATTERN)
  readonly parentType: string;

  @ApiPropertyOptional({
    description: 'JSON Logic, evaluated with `self` = the child',
  })
  @IsOptional()
  @IsJsonLogic()
  readonly when?: unknown;
}

/** Counts the values chosen across fields: `state.<id>` = `{ keys, distinct, total, of }`. */
export class RulesetCounterDto {
  @ApiProperty({ example: 'classes' })
  @Matches(IDENTIFIER_PATTERN)
  readonly id: string;

  @ApiProperty({ example: ['class', 'levelClass'] })
  @IsArray()
  @ArrayNotEmpty()
  @Matches(IDENTIFIER_PATTERN, { each: true })
  readonly fields: string[];
}

export class CollectionSourceDto {
  @ApiPropertyOptional({ example: ['class-feature', 'racial-trait'] })
  @IsOptional()
  @IsArray()
  @ArrayNotEmpty()
  @Matches(KEBAB_CASE_PATTERN, { each: true })
  readonly types?: string[];

  @ApiPropertyOptional({ example: 'equipment', description: 'State list path' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  readonly path?: string;
}

/** Builds `state.<id>`: one object per element, from an object template of JSON Logic leaves. */
export class RulesetCollectionDto {
  @ApiProperty({ example: 'sheetAbilities' })
  @Matches(IDENTIFIER_PATTERN)
  readonly id: string;

  @ApiProperty({ type: CollectionSourceDto })
  @ValidateNested()
  @Type(() => CollectionSourceDto)
  readonly from: CollectionSourceDto;

  @ApiPropertyOptional({ description: 'JSON Logic, evaluated with `item`' })
  @IsOptional()
  @IsJsonLogic()
  readonly where?: unknown;

  @ApiPropertyOptional({
    description: 'JSON Logic sort key, evaluated with `item`',
  })
  @IsOptional()
  @IsJsonLogic()
  readonly sort?: unknown;

  @ApiProperty({
    description: 'Dotted target path → JSON Logic evaluated with `item`',
    example: {
      name: { var: 'item.label' },
      'uses.max': { var: 'item.values.usesCount' },
    },
  })
  @IsObject()
  readonly item: Record<string, unknown>;
}

/** Where a fact reads its value: entry preview state path, entry `data` path, or attached children types. */
export class EntryFactSourceDto {
  @ApiPropertyOptional({
    example: 'abilityBonuses',
    description: 'Path in the entry preview state',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  readonly path?: string;

  @ApiPropertyOptional({
    example: 'hitDie',
    description: 'Path in the entry data',
  })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  readonly data?: string;

  @ApiPropertyOptional({ example: ['racial-trait'] })
  @IsOptional()
  @IsArray()
  @ArrayNotEmpty()
  @Matches(KEBAB_CASE_PATTERN, { each: true })
  readonly children?: string[];
}

/** One line of the technical summary of an entry (option details). */
export class RulesetEntryFactDto {
  @ApiProperty({ example: 'speed' })
  @Matches(IDENTIFIER_PATTERN)
  readonly id: string;

  @ApiProperty({ example: ['race', 'subrace'] })
  @IsArray()
  @ArrayNotEmpty()
  @Matches(KEBAB_CASE_PATTERN, { each: true })
  readonly types: string[];

  @ApiProperty({ type: TranslatedLabel })
  @IsTranslatedLabel()
  readonly label: TranslatedLabel;

  @ApiProperty({ type: EntryFactSourceDto })
  @ValidateNested()
  @Type(() => EntryFactSourceDto)
  readonly source: EntryFactSourceDto;

  @ApiProperty({ enum: ENTRY_FACT_FORMATS })
  @IsIn(ENTRY_FACT_FORMATS)
  readonly format: EntryFactFormat;

  @ApiPropertyOptional({
    example: 'ability',
    description: 'Entry type whose labels name the keys',
  })
  @IsOptional()
  @Matches(KEBAB_CASE_PATTERN)
  readonly labelsFrom?: string;

  @ApiPropertyOptional({
    enum: ENTRY_FACT_PLACES,
    isArray: true,
    description: 'Where the fact is shown (default: both)',
  })
  @IsOptional()
  @IsArray()
  @ArrayNotEmpty()
  @IsIn(ENTRY_FACT_PLACES, { each: true })
  readonly shownIn?: EntryFactPlace[];

  @ApiPropertyOptional({
    description: 'Translated label of each scalar value (e.g. Medium → M)',
  })
  @IsOptional()
  @IsObject()
  readonly valueLabels?: Record<string, TranslatedLabel>;
}

/** Records which selected entry or grant choice wrote under `path` (sources of a bonus or a proficiency). */
export class RulesetBreakdownDto {
  @ApiProperty({ example: 'abilityBonuses' })
  @Matches(IDENTIFIER_PATTERN)
  readonly id: string;

  @ApiProperty({ example: 'abilityBonuses', description: 'State path' })
  @IsString()
  @IsNotEmpty()
  readonly path: string;
}
