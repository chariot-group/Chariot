import { describe, expect, it, vi } from "vitest";

vi.mock("@/services/LevelUpService", () => ({ default: { getStatus: vi.fn() } }));

import { builderAnswersToCopy } from "@/lib/characterBuilder/builderAnswersCopy";
import type { LevelUpStatus } from "@/services/LevelUpService";

const status = (overrides: Partial<LevelUpStatus>): LevelUpStatus => ({
  rulesetId: "r1",
  gameSystem: "dnd5e",
  builderLevel: 4,
  characterLevel: 4,
  answersSource: "stored",
  builderAnswers: { class: "fighter" },
  unavailableReason: null,
  draft: { baseLevel: 4, answers: { hitPoints: { 5: 6 } }, baseAnswers: null, updatedAt: null, stale: false },
  ...overrides,
});

describe("builderAnswersToCopy — FR-character-level-up-draft (Stored builder choices) / FR-character-duplicate", () => {
  it("nominal: copies the stored answers and their level, never the draft", async () => {
    const copy = await builderAnswersToCopy("p1", async () => status({}));

    expect(copy).toEqual({ builderAnswers: { class: "fighter" }, builderLevel: 4 });
  });

  it("edge: a character created without the builder copies nothing", async () => {
    expect(await builderAnswersToCopy("p1", async () => status({ builderAnswers: null, builderLevel: null }))).toEqual({});
  });

  it("failure: a refused read (not the owner) copies nothing and does not throw", async () => {
    expect(
      await builderAnswersToCopy("p1", async () => {
        throw new Error("403");
      }),
    ).toEqual({});
  });
});
