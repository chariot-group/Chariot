import type { CodexGameSystem } from "@/constants/gameSystems";
import type { CodexCreateSelection } from "@/lib/codexCharacterCreate";
import {
    widenCrRangeDown,
    type CrRange,
    type EncounterBudget,
    type EncounterTier,
} from "@/lib/encounterBuilder";
import CodexService, { type CodexMonsterItem } from "@/services/CodexService";

/** Codex results fetched per tier, offered in each slot select. */
const TIER_OPTIONS_SIZE = 50;

export interface EncounterCodexOptions {
    lang: string;
    gameSystem?: CodexGameSystem;
}

export interface TierOptions {
    tier: EncounterTier;
    /** Range actually searched (widened once when the budget range was empty). */
    range: CrRange;
    monsters: CodexMonsterItem[];
}

async function searchRange(range: CrRange, options: EncounterCodexOptions): Promise<CodexMonsterItem[]> {
    const response = await CodexService.searchMonsters("", options.lang, 1, TIER_OPTIONS_SIZE, options.gameSystem, range);
    return (response.data ?? []).filter((monster) => monster.languages.includes(options.lang));
}

/**
 * Codex monsters offered for every tier of the budget. A tier whose range is empty is widened one CR step down
 * once; it stays empty (`monsters: []`) when that is still empty. Codex errors are propagated.
 * @see FR-group-npc-encounter-builder
 */
export async function loadTierOptions(budget: EncounterBudget, options: EncounterCodexOptions): Promise<TierOptions[]> {
    const result: TierOptions[] = [];
    for (const { tier, range } of budget.tiers) {
        let searched = range;
        let monsters = await searchRange(range, options);
        if (monsters.length === 0) {
            const widened = widenCrRangeDown(range);
            if (widened) {
                searched = widened;
                monsters = await searchRange(widened, options);
            }
        }
        result.push({ tier, range: searched, monsters });
    }
    return result;
}

/** Full monster (translation and spells) for the create draft, like the Codex preview does. */
async function hydrateMonster(monster: CodexMonsterItem, lang: string): Promise<CodexMonsterItem> {
    const detail = await CodexService.getMonsterById(monster._id, lang);
    const item = detail ? CodexService.overlayMonsterTranslationsFromDetail(monster, detail, [lang]) : monster;
    const [populated] = await CodexService.populateMonstersList([item]);
    return populated ?? item;
}

/** One NPC create selection per slot, in slot order; each distinct monster is fetched once. */
export async function buildEncounterSelections(
    slotMonsters: CodexMonsterItem[],
    lang: string,
): Promise<CodexCreateSelection[]> {
    const hydrated = new Map<string, CodexMonsterItem>();
    const selections: CodexCreateSelection[] = [];
    for (const monster of slotMonsters) {
        let full = hydrated.get(monster._id);
        if (!full) {
            full = await hydrateMonster(monster, lang);
            hydrated.set(monster._id, full);
        }
        selections.push({ kind: "npc", draft: CodexService.convertToChariotNPC(full, lang) });
    }
    return selections;
}
