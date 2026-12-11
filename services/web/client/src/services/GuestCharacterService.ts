import apiClient from "@/services/ApiService";
import type { Player } from "@/types/character";
import type { BuilderAnswers } from "@/lib/rulesetEngine/types";

/**
 * Guest sheets (adventure service): created and changed without an account, saved once to an account. The token is
 * sent as a header so it never appears in API URLs, logs or metrics.
 * @see FR-character-builder-guest
 */

export const GUEST_TOKEN_HEADER = "X-Guest-Token";
export const TURNSTILE_TOKEN_HEADER = "X-Turnstile-Token";

export type GuestCharacterSheet = Omit<Player, "_id" | "createdBy" | "groups" | "avatar">;

export type GuestCharacterView =
  | {
      status: "unsaved";
      sheet: GuestCharacterSheet;
      rulesetId: string | null;
      builderAnswers: BuilderAnswers | null;
      builderLevel: number | null;
    }
  | { status: "saved"; characterId: string }
  | { status: "deleted" };

export type UnsavedGuestCharacter = Extract<GuestCharacterView, { status: "unsaved" }>;

type ApiResponse<T> = { message: string; data: T };

const BASE_PATH = "/guest-characters";
const tokenHeaders = (token: string) => ({ headers: { [GUEST_TOKEN_HEADER]: token } });

/** HTTP status of a failed call (`undefined` for a network error). */
export const guestErrorStatus = (error: unknown): number | undefined =>
  (error as { response?: { status?: number } } | undefined)?.response?.status;

/** A Player built from a guest sheet, for the read-only sheet and the PDF (no id, no owner, no photo). */
export function guestSheetAsPlayer(sheet: GuestCharacterSheet): Player {
  return { ...(sheet as Player), _id: "", avatar: "", groups: [] };
}

class GuestCharacterService {
  /** `humanToken`: Cloudflare Turnstile token, required by the API when it has a secret key (Anti-abuse). */
  async create(
    draft: Partial<Player>,
    humanToken: string | null = null,
  ): Promise<UnsavedGuestCharacter & { token: string }> {
    const response = await apiClient().post<ApiResponse<UnsavedGuestCharacter & { token: string }>>(
      BASE_PATH,
      draft,
      humanToken ? { headers: { [TURNSTILE_TOKEN_HEADER]: humanToken } } : undefined,
    );
    return response.data.data;
  }

  async get(token: string): Promise<GuestCharacterView> {
    const response = await apiClient().get<ApiResponse<GuestCharacterView>>(
      `${BASE_PATH}/current`,
      tokenHeaders(token),
    );
    return response.data.data;
  }

  async update(token: string, draft: Partial<Player>): Promise<UnsavedGuestCharacter> {
    const response = await apiClient().put<ApiResponse<UnsavedGuestCharacter>>(
      `${BASE_PATH}/current`,
      draft,
      tokenHeaders(token),
    );
    return response.data.data;
  }

  /** Creates the Player of the signed-in account from the creation form data, then links the guest sheet to it. */
  async saveToAccount(token: string, data: unknown): Promise<Player> {
    const response = await apiClient().post<ApiResponse<Player>>(
      `${BASE_PATH}/current/save`,
      data,
      tokenHeaders(token),
    );
    return response.data.data;
  }
}

const guestCharacterService = new GuestCharacterService();
export default guestCharacterService;
