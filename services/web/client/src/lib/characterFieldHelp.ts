/**
 * Help catalog of the character sheet edit fields: the technical rules shown in each field help popover.
 * The bounds declared here are also the ones given to the inputs (`min`, `max`), so the help can
 * never announce a constraint the field does not enforce. Business texts live in the messages
 * (`characterDetail.fieldHelp.fields.<id>`).
 * @see FR-character-field-help
 */

/** Kind of value the field accepts; drives the format rule line. */
export type CharacterFieldHelpKind = "text" | "longText" | "tags" | "number" | "select" | "toggle" | "dice" | "group";

/** Extra translated rule lines (`characterDetail.fieldHelp.notes.<note>`). */
export type CharacterFieldHelpNote =
  | "levelSyncsExperience"
  | "classLevelMax"
  | "classRequired"
  | "computedOverride"
  | "sessionOnly"
  | "distanceUnit"
  | "heightUnit"
  | "weightUnit"
  | "currentHpMax"
  | "hitDiceRemainingMax"
  | "counterCurrentMax"
  | "atWillWhenEmpty"
  | "computedFromCaster"
  | "suggestionsAvailable"
  | "damageTypesList"
  | "perItem"
  | "signedNumber"
  | "decimalAllowed"
  | "fractionAllowed"
  | "levelSuggested"
  | "maxHpAtLeastCurrent"
  | "abilityModifier"
  | "skillBonus";

export interface CharacterFieldHelpSpec {
  kind: CharacterFieldHelpKind;
  required?: boolean;
  min?: number;
  max?: number;
  /** Only when a limit is actually enforced; otherwise text fields announce « no limit ». */
  maxLength?: number;
  notes?: readonly CharacterFieldHelpNote[];
}

const text = { kind: "text" } as const satisfies CharacterFieldHelpSpec;
const longText = { kind: "longText" } as const satisfies CharacterFieldHelpSpec;
const tags = { kind: "tags", notes: ["suggestionsAvailable"] } as const satisfies CharacterFieldHelpSpec;
const toggle = { kind: "toggle" } as const satisfies CharacterFieldHelpSpec;
const select = { kind: "select" } as const satisfies CharacterFieldHelpSpec;
const speed = { kind: "number", min: 0, notes: ["distanceUnit"] } as const satisfies CharacterFieldHelpSpec;
const ability = {
  kind: "number",
  min: 1,
  max: 30,
  notes: ["abilityModifier"],
} as const satisfies CharacterFieldHelpSpec;
const skill = { kind: "group", notes: ["skillBonus"] } as const satisfies CharacterFieldHelpSpec;
const list = { kind: "group" } as const satisfies CharacterFieldHelpSpec;

export const CHARACTER_FIELD_HELP = {
  // Identity
  firstname: text,
  lastname: text,
  surname: text,
  race: text,
  subrace: text,
  level: { kind: "number", min: 1, max: 20, notes: ["levelSyncsExperience"] },
  experience: { kind: "number", min: 0, notes: ["levelSyncsExperience"] },
  alignment: select,
  background: text,
  className: { kind: "select", required: true, notes: ["classRequired"] },
  classLevel: { kind: "number", min: 1, notes: ["classLevelMax"] },
  subclass: text,
  npcType: text,
  npcSubtype: text,
  challengeRating: { kind: "number", notes: ["fractionAllowed"] },
  npcExperience: { kind: "number", min: 0 },

  // General tab
  passivePerception: { kind: "number", min: 1, max: 40, notes: ["computedOverride"] },
  npcPassivePerception: { kind: "number", notes: ["computedOverride"] },
  inspiration: { kind: "toggle", notes: ["sessionOnly"] },
  exhaustion: { kind: "select", min: 0, max: 6, notes: ["sessionOnly"] },
  languages: tags,
  tools: tags,
  weapons: tags,
  armors: tags,
  proficiencyBonus: { kind: "number", min: 2, max: 6, notes: ["levelSuggested"] },
  abilityScores: { kind: "group", min: 1, max: 30, notes: ["perItem"] },
  abilityStrength: ability,
  abilityDexterity: ability,
  abilityConstitution: ability,
  abilityIntelligence: ability,
  abilityWisdom: ability,
  abilityCharisma: ability,
  savingThrows: { kind: "group", notes: ["perItem"] },
  skills: { kind: "group", notes: ["perItem"] },
  skillAcrobatics: skill,
  skillArcana: skill,
  skillAthletics: skill,
  skillStealth: skill,
  skillAnimalHandling: skill,
  skillSleightHand: skill,
  skillHistory: skill,
  skillIntimidation: skill,
  skillInsight: skill,
  skillInvestigation: skill,
  skillMedicine: skill,
  skillNature: skill,
  skillPerception: skill,
  skillPersuasion: skill,
  skillReligion: skill,
  skillPerformance: skill,
  skillSurvival: skill,
  skillDeception: skill,
  enableHalfProficiency: toggle,
  enableExpertise: toggle,
  senseName: text,
  senseValue: { kind: "number", min: 0, notes: ["distanceUnit"] },

  // Statistics
  armorClass: { kind: "number", min: 0 },
  initiative: { kind: "number", notes: ["signedNumber"] },
  size: select,
  speedWalk: speed,
  speedClimb: speed,
  speedSwim: speed,
  speedFly: speed,
  speedBurrow: speed,
  currentHitPoints: { kind: "number", min: 0, notes: ["currentHpMax"] },
  maxHitPoints: { kind: "number", min: 0, notes: ["maxHpAtLeastCurrent"] },
  tempHitPoints: { kind: "number", min: 0 },
  hitDice: select,
  hitDiceRemaining: { kind: "number", min: 0, notes: ["hitDiceRemainingMax"] },
  npcHitDiceCount: { kind: "number", min: 1 },
  npcHitDiceBonus: { kind: "number", min: 0 },
  // Read-mode groups (values shown together in read mode)
  speeds: { kind: "group", min: 0, notes: ["distanceUnit"] },
  hitPoints: { kind: "group", min: 0, notes: ["currentHpMax"] },
  npcHitPointsRoll: { kind: "dice" },
  senses: { kind: "group", min: 0, notes: ["distanceUnit"] },
  deathSaves: { kind: "group", min: 0, max: 3 },
  actionsList: list,
  legendaryActions: list,
  lairActions: list,
  abilitiesAndTraits: list,
  spells: list,
  preparedSpells: list,

  // Abilities and traits
  abilityName: text,
  abilityDescription: longText,
  abilityHasCounter: toggle,
  abilityCounterMax: { kind: "number", min: 0 },
  abilityCounterCurrent: { kind: "number", min: 0, notes: ["counterCurrentMax"] },
  abilityCounterReset: toggle,

  // Combat tab
  actionName: { kind: "text", required: true },
  actionAttack: { kind: "number", notes: ["signedNumber"] },
  actionRange: { kind: "text" },
  actionDamage: { kind: "dice" },
  damageType: select,
  actionDescription: longText,
  resistances: { kind: "tags", notes: ["damageTypesList"] },
  vulnerabilities: { kind: "tags", notes: ["damageTypesList"] },
  immunities: { kind: "tags", notes: ["damageTypesList"] },

  // Magic tab
  spellcastingClass: select,
  spellcastingAbility: select,
  spellSaveDc: { kind: "number", notes: ["computedFromCaster"] },
  spellcastingAttackBonus: { kind: "number", notes: ["computedFromCaster"] },
  innateByUses: toggle,
  spellSlots: { kind: "group", min: 0, notes: ["perItem"] },
  spellName: text,
  spellLevel: { kind: "number", min: 0, max: 9 },
  spellSchool: select,
  spellEffectType: select,
  spellUsesPerDay: { kind: "number", min: 1, notes: ["atWillWhenEmpty"] },
  spellUsed: { kind: "number", min: 0 },
  spellCastingTime: text,
  spellRange: text,
  spellDuration: text,
  spellComponents: toggle,
  spellAttackBonus: { kind: "number", notes: ["computedFromCaster"] },
  spellDamage: { kind: "dice" },
  spellHealing: { kind: "dice" },
  spellDescription: longText,

  // Inventory tab
  coins: { kind: "group", min: 0, notes: ["perItem"] },
  equipment: longText,
  treasure: longText,

  // History tab
  age: { kind: "number", min: 0 },
  height: { kind: "number", min: 0, notes: ["heightUnit", "decimalAllowed"] },
  weight: { kind: "number", min: 0, notes: ["weightUnit", "decimalAllowed"] },
  eyes: text,
  skin: text,
  hair: text,
  appearanceDescription: longText,
  personalityTraits: longText,
  ideals: longText,
  bonds: longText,
  flaws: longText,
  alliesAndOrgs: longText,
  backstory: longText,
} as const satisfies Record<string, CharacterFieldHelpSpec>;

export type CharacterFieldHelpId = keyof typeof CHARACTER_FIELD_HELP;

export const CHARACTER_FIELD_HELP_IDS = Object.keys(CHARACTER_FIELD_HELP) as CharacterFieldHelpId[];

/** Bounds to spread on the field input, from the same source as its help. */
export function fieldBounds(id: CharacterFieldHelpId): { min?: number; max?: number } {
  const spec: CharacterFieldHelpSpec = CHARACTER_FIELD_HELP[id];
  return { min: spec.min, max: spec.max };
}

/** A rule line: translation key under `characterDetail.fieldHelp.rules` or `.notes`, with its values. */
export interface CharacterFieldHelpRuleLine {
  key: string;
  values?: Record<string, number>;
}

/**
 * Technical rule lines of a field, in display order: required / optional, value format and bounds,
 * then the field notes. Groups only list their bounds and notes (each item is its own field).
 */
export function characterFieldHelpRules(id: CharacterFieldHelpId): CharacterFieldHelpRuleLine[] {
  const spec: CharacterFieldHelpSpec = CHARACTER_FIELD_HELP[id];
  const lines: CharacterFieldHelpRuleLine[] = [];

  if (spec.kind !== "group") lines.push({ key: spec.required ? "rules.required" : "rules.optional" });

  switch (spec.kind) {
    case "text":
    case "longText":
      lines.push(
        spec.maxLength !== undefined
          ? { key: "rules.maxLength", values: { max: spec.maxLength } }
          : { key: "rules.noLengthLimit" },
      );
      break;
    case "tags":
      lines.push({ key: "rules.tags" });
      break;
    case "select":
      lines.push({ key: "rules.select" });
      break;
    case "toggle":
      lines.push({ key: "rules.toggle" });
      break;
    case "dice":
      lines.push({ key: "rules.dice" });
      break;
    default:
      break;
  }

  if (spec.kind === "number" || spec.kind === "group" || spec.kind === "select") {
    if (spec.min !== undefined && spec.max !== undefined) {
      lines.push({ key: "rules.range", values: { min: spec.min, max: spec.max } });
    } else if (spec.min !== undefined) {
      lines.push({ key: "rules.min", values: { min: spec.min } });
    } else if (spec.max !== undefined) {
      lines.push({ key: "rules.max", values: { max: spec.max } });
    } else if (spec.kind === "number") {
      lines.push({ key: "rules.number" });
    }
  }

  for (const note of spec.notes ?? []) lines.push({ key: `notes.${note}` });

  return lines;
}

/** Help id named by a ruleset field (`sheetHelp`), `undefined` when missing or unknown. */
export function sheetHelpId(id: string | undefined): CharacterFieldHelpId | undefined {
  return id !== undefined && isHelpId(id) ? id : undefined;
}

const isHelpId = (id: string): id is CharacterFieldHelpId =>
  Object.prototype.hasOwnProperty.call(CHARACTER_FIELD_HELP, id);
const capitalize = (key: string) => key.charAt(0).toUpperCase() + key.slice(1);

/** Help entry of an ability score (`strength` → `abilityStrength`), or `undefined` for an unknown key. */
export function abilityHelpId(abilityKey: string): CharacterFieldHelpId | undefined {
  const id = `ability${capitalize(abilityKey)}`;
  return isHelpId(id) ? id : undefined;
}

/** Help entry of a skill (`sleightHand` → `skillSleightHand`), or `undefined` for an unknown key. */
export function skillHelpId(skillKey: string): CharacterFieldHelpId | undefined {
  const id = `skill${capitalize(skillKey)}`;
  return isHelpId(id) ? id : undefined;
}
