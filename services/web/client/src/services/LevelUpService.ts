import apiClient from "@/services/ApiService";
import { DEFAULT_GAME_SYSTEM } from "@/constants/gameSystems";
import rulesetService from "@/services/RulesetService";
import { emitCharacterSheetUpdated } from "@/lib/sessionCharacterSyncBridge";
import { getSessionSnapshotForBroadcast } from "@/lib/sessionSnapshot";
import type { BuilderAnswers } from "@/lib/rulesetEngine/types";
import type { Player } from "@/types/character";

/**
 * Level-up draft API of a player character (owner only). The draft never travels with the sheet: only an applied
 * level-up is announced to the session, like any sheet save.
 * @see FR-character-level-up-draft
 */

export type LevelUpUnavailableReason = "max-level";

/** `stored`: answers stored at the current level are replayed; `sheet`: they are rebuilt from the sheet. */
export type LevelUpAnswersSource = "stored" | "sheet";

export type LevelUpDraft = {
  baseLevel: number;
  answers: BuilderAnswers;
  /** Base answers rebuilt from the sheet when the draft was built (`sheet` source). */
  baseAnswers: BuilderAnswers | null;
  updatedAt: string | null;
  stale: boolean;
};

export type LevelUpStatus = {
  rulesetId: string | null;
  gameSystem: string | null;
  builderLevel: number | null;
  /** Global level of the sheet: the level-up targets `characterLevel + 1`. */
  characterLevel: number;
  answersSource: LevelUpAnswersSource;
  /** Stored answers, only when they cover the current level. */
  builderAnswers: BuilderAnswers | null;
  unavailableReason: LevelUpUnavailableReason | null;
  draft: LevelUpDraft | null;
};

export type ApplyLevelUpPayload = {
  baseLevel: number;
  builderAnswers: BuilderAnswers;
  /** Sheet with the level gains (`computeLevelUpGains`); groups and level are not sent (set by the API). */
  sheet: Partial<Player>;
};

type ApiResponse<T> = { message: string; data: T };

const basePath = (characterId: string) => `/characters/players/${encodeURIComponent(characterId)}/level-up`;

class LevelUpService {
  async getStatus(characterId: string): Promise<LevelUpStatus> {
    const response = await apiClient().get<ApiResponse<LevelUpStatus>>(basePath(characterId));
    return response.data.data;
  }

  async saveDraft(
    characterId: string,
    baseLevel: number,
    answers: BuilderAnswers,
    baseAnswers?: BuilderAnswers | null,
  ): Promise<LevelUpDraft> {
    const response = await apiClient().put<ApiResponse<LevelUpDraft>>(`${basePath(characterId)}/draft`, {
      baseLevel,
      answers,
      ...(baseAnswers ? { baseAnswers } : {}),
    });
    return response.data.data;
  }

  async deleteDraft(characterId: string): Promise<void> {
    await apiClient().delete(`${basePath(characterId)}/draft`);
  }

  async apply(characterId: string, payload: ApplyLevelUpPayload): Promise<Player> {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { groups, progression, ...sheet } = payload.sheet;
    const response = await apiClient().post<ApiResponse<Player>>(basePath(characterId), { ...payload, sheet });
    // FR-session-combat-sync: the applied sheet is synchronized like any sheet save.
    const snap = getSessionSnapshotForBroadcast();
    if (snap) emitCharacterSheetUpdated(snap.code, characterId);
    return response.data.data;
  }
}

const levelUpService = new LevelUpService();
export default levelUpService;

/** Published ruleset of a character: its own (archived versions resolve to the published one), else its game system. */
/** Highest character level of the `dnd5e-2014` ruleset: no level-up is offered there (same bound as the API). */
export const MAX_CHARACTER_LEVEL = 20;

export async function resolveLevelUpRuleset(status: Pick<LevelUpStatus, "rulesetId" | "gameSystem">) {
  if (status.rulesetId) {
    const resolved = await rulesetService.resolveRuleset({ rulesetId: status.rulesetId });
    if (resolved) return resolved;
  }
  // Legacy sheets have no game system: D&D 5e by default (FR-game-system).
  return rulesetService.resolveRuleset({ gameSystem: status.gameSystem ?? DEFAULT_GAME_SYSTEM });
}
