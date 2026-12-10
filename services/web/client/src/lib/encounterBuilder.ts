/**
 * Encounter budget for the group creation encounter builder (D&D 5e 2024).
 * @see FR-group-npc-encounter-builder
 */

export type EncounterDifficulty = "low" | "moderate" | "high";
/** Opponent tiers: `adversary` alone, then `minion` + `boss`, then `minion` + `lieutenant` + `boss`. */
export type EncounterTier = "adversary" | "minion" | "lieutenant" | "boss";

export const ENCOUNTER_DIFFICULTIES: EncounterDifficulty[] = ["low", "moderate", "high"];

export const ENCOUNTER_LIMITS = {
    minPlayers: 1,
    maxPlayers: 10,
    minLevel: 1,
    maxLevel: 20,
    maxTiers: 3,
} as const;

/** Bounds of the monster count of each tier. */
export const TIER_COUNT_LIMITS: Record<EncounterTier, { min: number; max: number }> = {
    adversary: { min: 1, max: 20 },
    minion: { min: 1, max: 20 },
    lieutenant: { min: 1, max: 10 },
    boss: { min: 1, max: 5 },
};

/** Tiers and budget share for 1, 2 and 3 tiers. */
const TIER_LAYOUTS: Array<Array<{ tier: EncounterTier; share: number }>> = [
    [{ tier: "adversary", share: 1 }],
    [
        { tier: "minion", share: 0.4 },
        { tier: "boss", share: 0.6 },
    ],
    [
        { tier: "minion", share: 0.2 },
        { tier: "lieutenant", share: 0.3 },
        { tier: "boss", share: 0.5 },
    ],
];

/** Tiers whose slots get the same proposal (a pack); the others get distinct monsters. */
export function isPackTier(tier: EncounterTier): boolean {
    return tier === "adversary" || tier === "minion";
}

/** XP per character, by level (index 0 = level 1). */
const XP_PER_CHARACTER: Record<EncounterDifficulty, number[]> = {
    low: [50, 100, 150, 250, 500, 600, 750, 1000, 1300, 1600, 1900, 2200, 2600, 2900, 3300, 3800, 4500, 5000, 5500, 6400],
    moderate: [
        75, 150, 225, 375, 750, 1000, 1300, 1700, 2000, 2300, 2900, 3700, 4200, 4900, 5400, 6100, 7200, 8700, 10700, 13200,
    ],
    high: [
        100, 200, 400, 500, 1100, 1400, 1700, 2100, 2600, 3100, 4100, 4700, 5400, 6200, 7800, 9800, 11700, 14200, 17200,
        22000,
    ],
};

/** Challenge rating scale with the XP of a creature of that CR. */
export const CR_XP_SCALE: Array<{ cr: number; xp: number }> = [
    { cr: 0, xp: 10 },
    { cr: 0.125, xp: 25 },
    { cr: 0.25, xp: 50 },
    { cr: 0.5, xp: 100 },
    { cr: 1, xp: 200 },
    { cr: 2, xp: 450 },
    { cr: 3, xp: 700 },
    { cr: 4, xp: 1100 },
    { cr: 5, xp: 1800 },
    { cr: 6, xp: 2300 },
    { cr: 7, xp: 2900 },
    { cr: 8, xp: 3900 },
    { cr: 9, xp: 5000 },
    { cr: 10, xp: 5900 },
    { cr: 11, xp: 7200 },
    { cr: 12, xp: 8400 },
    { cr: 13, xp: 10000 },
    { cr: 14, xp: 11500 },
    { cr: 15, xp: 13000 },
    { cr: 16, xp: 15000 },
    { cr: 17, xp: 18000 },
    { cr: 18, xp: 20000 },
    { cr: 19, xp: 22000 },
    { cr: 20, xp: 25000 },
    { cr: 21, xp: 33000 },
    { cr: 22, xp: 41000 },
    { cr: 23, xp: 50000 },
    { cr: 24, xp: 62000 },
    { cr: 25, xp: 75000 },
    { cr: 26, xp: 90000 },
    { cr: 27, xp: 105000 },
    { cr: 28, xp: 120000 },
    { cr: 29, xp: 135000 },
    { cr: 30, xp: 155000 },
];

export interface TierCount {
    tier: EncounterTier;
    count: number;
}

export interface EncounterInputs {
    playerLevels: number[];
    difficulty: EncounterDifficulty;
    /** In layout order (see `tiersForLayout`). */
    tiers: TierCount[];
}

export interface CrRange {
    minCr: number;
    maxCr: number;
}

export interface TierBudget {
    tier: EncounterTier;
    count: number;
    /** XP available for each monster of this tier. */
    perMonsterXp: number;
    range: CrRange;
}

export interface EncounterBudget {
    totalXp: number;
    tiers: TierBudget[];
}

export type EncounterInputError = "playerCount" | "playerLevel" | `count:${EncounterTier}`;

/** Tier names for a layout of 1 to 3 tiers. */
export function tiersForLayout(tierCount: number): EncounterTier[] {
    const layout = TIER_LAYOUTS[Math.min(Math.max(tierCount, 1), ENCOUNTER_LIMITS.maxTiers) - 1];
    return layout.map(({ tier }) => tier);
}

/**
 * Adds a tier (`+1`) or removes the last added one (`-1`), keeping counts: the pack (adversary ↔ minion) keeps its
 * count, a new boss or lieutenant starts at 1.
 */
export function changeTierLayout(tiers: TierCount[], delta: 1 | -1): TierCount[] {
    const nextLength = tiers.length + delta;
    if (nextLength < 1 || nextLength > ENCOUNTER_LIMITS.maxTiers) return tiers;
    const countOf = (tier: EncounterTier) => tiers.find((entry) => entry.tier === tier)?.count;
    const packCount = countOf("adversary") ?? countOf("minion") ?? 1;
    return tiersForLayout(nextLength).map((tier) => ({
        tier,
        count: isPackTier(tier) ? packCount : (countOf(tier) ?? 1),
    }));
}

function isIntegerBetween(value: number, min: number, max: number): boolean {
    return Number.isInteger(value) && value >= min && value <= max;
}

export function isValidPlayerCount(count: number): boolean {
    return isIntegerBetween(count, ENCOUNTER_LIMITS.minPlayers, ENCOUNTER_LIMITS.maxPlayers);
}

export function isValidLevel(level: number): boolean {
    return isIntegerBetween(level, ENCOUNTER_LIMITS.minLevel, ENCOUNTER_LIMITS.maxLevel);
}

/** Returns every invalid input; an empty list means the inputs are valid. */
export function validateEncounterInputs(inputs: EncounterInputs): EncounterInputError[] {
    const errors: EncounterInputError[] = [];
    if (!isValidPlayerCount(inputs.playerLevels.length)) errors.push("playerCount");
    if (inputs.playerLevels.some((level) => !isValidLevel(level))) errors.push("playerLevel");
    for (const { tier, count } of inputs.tiers) {
        const { min, max } = TIER_COUNT_LIMITS[tier];
        if (!isIntegerBetween(count, min, max)) errors.push(`count:${tier}`);
    }
    return errors;
}

/** Sum of the XP per character of every PC for the chosen difficulty. */
export function computeTotalXp(playerLevels: number[], difficulty: EncounterDifficulty): number {
    return playerLevels.reduce((total, level) => total + (XP_PER_CHARACTER[difficulty][level - 1] ?? 0), 0);
}

/** Highest CR whose XP fits the budget, and the CR one step below. CR 0 to 0 when nothing fits. */
export function crRangeForXp(perMonsterXp: number): CrRange {
    let maxIndex = -1;
    CR_XP_SCALE.forEach(({ xp }, index) => {
        if (xp <= perMonsterXp) maxIndex = index;
    });
    if (maxIndex <= 0) {
        return { minCr: 0, maxCr: 0 };
    }
    return { minCr: CR_XP_SCALE[maxIndex - 1].cr, maxCr: CR_XP_SCALE[maxIndex].cr };
}

/** Widens the range one CR step down; `null` when it already starts at CR 0. */
export function widenCrRangeDown(range: CrRange): CrRange | null {
    const minIndex = CR_XP_SCALE.findIndex(({ cr }) => cr === range.minCr);
    if (minIndex <= 0) return null;
    return { minCr: CR_XP_SCALE[minIndex - 1].cr, maxCr: range.maxCr };
}

/** Full budget: total XP, then per tier with its layout share. Assumes valid inputs. */
export function computeEncounterBudget(inputs: EncounterInputs): EncounterBudget {
    const totalXp = computeTotalXp(inputs.playerLevels, inputs.difficulty);
    const layout = TIER_LAYOUTS[inputs.tiers.length - 1] ?? [];
    const tiers = layout.map(({ tier, share }) => {
        const count = inputs.tiers.find((entry) => entry.tier === tier)?.count ?? 0;
        const perMonsterXp = count > 0 ? Math.floor((totalXp * share) / count) : 0;
        return { tier, count, perMonsterXp, range: crRangeForXp(perMonsterXp) };
    });
    return { totalXp, tiers };
}

/**
 * Whether a step can be opened from the breadcrumb: every step before it is valid, and it was already reached or is
 * the next one. Going back never loses what was entered, so a reached step stays reachable.
 */
export function isStepReachable(index: number, current: number, furthest: number, stepValid: boolean[]): boolean {
    return index <= Math.max(furthest, current + 1) && stepValid.slice(0, index).every(Boolean);
}
