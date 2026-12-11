/** @see FR-group-npc-encounter-builder */

import { describe, expect, it } from "vitest";
import {
    changeTierLayout,
    computeEncounterBudget,
    computeTotalXp,
    crRangeForXp,
    isStepReachable,
    validateEncounterInputs,
    widenCrRangeDown,
    type EncounterInputs,
} from "@/lib/encounterBuilder";

describe("FR-group-npc-encounter-builder — budget", () => {
    it("splits 900 XP between 4 minions and 1 boss", () => {
        const budget = computeEncounterBudget({
            playerLevels: [3, 3, 3, 3],
            difficulty: "moderate",
            tiers: [
                { tier: "minion", count: 4 },
                { tier: "boss", count: 1 },
            ],
        });

        expect(budget.totalXp).toBe(900);
        expect(budget.tiers).toEqual([
            { tier: "minion", count: 4, perMonsterXp: 90, range: { minCr: 0.125, maxCr: 0.25 } },
            { tier: "boss", count: 1, perMonsterXp: 540, range: { minCr: 1, maxCr: 2 } },
        ]);
    });

    it("gives 100 % to a single tier and 20 / 30 / 50 % to three tiers", () => {
        const one = computeEncounterBudget({
            playerLevels: [5],
            difficulty: "low",
            tiers: [{ tier: "adversary", count: 2 }],
        });
        expect(one.tiers[0].perMonsterXp).toBe(250);

        const three = computeEncounterBudget({
            playerLevels: [5, 5],
            difficulty: "low",
            tiers: [
                { tier: "minion", count: 1 },
                { tier: "lieutenant", count: 1 },
                { tier: "boss", count: 1 },
            ],
        });
        expect(three.tiers.map(({ perMonsterXp }) => perMonsterXp)).toEqual([200, 300, 500]);
    });

    it("sums mixed levels", () => {
        expect(computeTotalXp([1, 5, 20], "high")).toBe(100 + 1100 + 22000);
    });

    it("falls back to CR 0 when the budget is below CR 1/8", () => {
        expect(crRangeForXp(20)).toEqual({ minCr: 0, maxCr: 0 });
    });

    it("widens one step down, and not below CR 0", () => {
        expect(widenCrRangeDown({ minCr: 1, maxCr: 2 })).toEqual({ minCr: 0.5, maxCr: 2 });
        expect(widenCrRangeDown({ minCr: 0, maxCr: 0 })).toBeNull();
    });
});

describe("FR-group-npc-encounter-builder — tiers", () => {
    it("adds tiers: adversaries → minions + boss → minions + lieutenants + boss", () => {
        const two = changeTierLayout([{ tier: "adversary", count: 6 }], 1);
        expect(two).toEqual([
            { tier: "minion", count: 6 },
            { tier: "boss", count: 1 },
        ]);
        const three = changeTierLayout([two[0], { tier: "boss", count: 2 }], 1);
        expect(three).toEqual([
            { tier: "minion", count: 6 },
            { tier: "lieutenant", count: 1 },
            { tier: "boss", count: 2 },
        ]);
    });

    it("removes tiers back, keeping the pack count", () => {
        const three = [
            { tier: "minion" as const, count: 5 },
            { tier: "lieutenant" as const, count: 2 },
            { tier: "boss" as const, count: 1 },
        ];
        expect(changeTierLayout(three, -1)).toEqual([
            { tier: "minion", count: 5 },
            { tier: "boss", count: 1 },
        ]);
        expect(changeTierLayout(changeTierLayout(three, -1), -1)).toEqual([{ tier: "adversary", count: 5 }]);
    });

    it("does not go below one tier or above three", () => {
        const one = [{ tier: "adversary" as const, count: 1 }];
        expect(changeTierLayout(one, -1)).toBe(one);
        const three = changeTierLayout(changeTierLayout(one, 1), 1);
        expect(changeTierLayout(three, 1)).toBe(three);
    });
});

describe("FR-group-npc-encounter-builder — validation", () => {
    const valid: EncounterInputs = {
        playerLevels: [3],
        difficulty: "moderate",
        tiers: [{ tier: "adversary", count: 3 }],
    };

    it("accepts valid inputs", () => {
        expect(validateEncounterInputs(valid)).toEqual([]);
    });

    it("rejects out-of-range party, levels and tier counts", () => {
        expect(validateEncounterInputs({ ...valid, playerLevels: [] })).toContain("playerCount");
        expect(validateEncounterInputs({ ...valid, playerLevels: [Number.NaN] })).toContain("playerLevel");
        expect(validateEncounterInputs({ ...valid, tiers: [{ tier: "adversary", count: 0 }] })).toEqual([
            "count:adversary",
        ]);
        expect(
            validateEncounterInputs({
                ...valid,
                tiers: [
                    { tier: "minion", count: 2 },
                    { tier: "boss", count: 6 },
                ],
            }),
        ).toEqual(["count:boss"]);
    });
});

describe("FR-group-npc-encounter-builder — step navigation", () => {
    const allValid = [true, true, true, true, true];

    it("nominal: from the last step, every earlier step can be reopened, and forward again", () => {
        expect(isStepReachable(1, 4, 4, allValid)).toBe(true);
        expect(isStepReachable(4, 1, 4, allValid)).toBe(true);
    });

    it("edge: a step not reached yet cannot be skipped to, the next one can", () => {
        expect(isStepReachable(2, 1, 1, allValid)).toBe(true);
        expect(isStepReachable(3, 1, 1, allValid)).toBe(false);
    });

    it("guard: an invalid earlier step blocks the steps after it", () => {
        expect(isStepReachable(3, 0, 4, [false, true, true, true, true])).toBe(false);
        expect(isStepReachable(0, 3, 4, [false, true, true, true, true])).toBe(true);
    });
});
