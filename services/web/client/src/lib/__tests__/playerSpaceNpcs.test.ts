import { afterEach, describe, expect, it, vi } from "vitest";
import { configureStore } from "@reduxjs/toolkit";

const {
    getPlayersWithoutGroup,
    getUnlinkedNpcsWithoutGroup,
    getNpcsByLinkedPlayers,
    getCampaigns,
} = vi.hoisted(() => ({
    getPlayersWithoutGroup: vi.fn(),
    getUnlinkedNpcsWithoutGroup: vi.fn(),
    getNpcsByLinkedPlayers: vi.fn(),
    getCampaigns: vi.fn(),
}));

vi.mock("@/services/CharacterService", () => ({
    default: { getPlayersWithoutGroup, getUnlinkedNpcsWithoutGroup, getNpcsByLinkedPlayers, getCharacterById: vi.fn() },
}));
vi.mock("@/services/CampaignService", () => ({ default: { getCampaigns, getCampaignById: vi.fn() } }));
vi.mock("@/services/GroupService", () => ({ default: { getAllGroupsByCampaign: vi.fn() } }));
vi.mock("@/logger/reportClientIssue", () => ({ reportClientIssue: vi.fn() }));

import { loadPlayerSpaceNpcs } from "@/lib/playerSpaceNpcs";
import NavigationService from "@/services/NavigationService";
import characterReducer, {
    fetchCharactersWithoutGroupStart,
    fetchCharactersWithoutGroupSuccess,
    selectCharactersWithoutGroupIncomplete,
    selectCharactersWithoutGroupNeedsLoad,
} from "@/store/slices/characterSlice";
import campaignReducer from "@/store/slices/campaignSlice";
import type { AppDispatch, RootState } from "@/store";
import type { Character, NPC } from "@/types/character";

const player = { _id: "p1", kind: "player", groups: [] } as unknown as Character;
const unlinkedNpc = { _id: "n1", kind: "npc", groups: [] } as unknown as NPC;
const linkedNpc = { _id: "n2", kind: "npc", groups: [] } as unknown as NPC;

function makeStore(preloaded?: Partial<RootState["character"]>) {
    const character = { ...characterReducer(undefined, { type: "@@init" }), ...preloaded };
    const store = configureStore({
        reducer: { character: characterReducer, campaign: campaignReducer },
        preloadedState: { character },
    });
    return {
        dispatch: store.dispatch as unknown as AppDispatch,
        getState: () => store.getState() as unknown as RootState,
    };
}

/** Players shown, NPC request launched and never settled. */
function playersLoadedNpcsPending() {
    const store = makeStore();
    store.dispatch(fetchCharactersWithoutGroupStart());
    store.dispatch(fetchCharactersWithoutGroupSuccess({ characters: [player], total: 1 }));
    return store;
}

describe("FR-sidebar-navigation — player space list (players + NPCs without group)", () => {
    afterEach(() => {
        vi.clearAllMocks();
    });

    it("nominal: the list is marked loaded only once players and NPCs are loaded", async () => {
        const { dispatch, getState } = playersLoadedNpcsPending();
        expect(getState().character.npcsLoadedWithoutGroup).toBe(false);
        expect(getState().character.lastFetchWithoutGroup).toBeNull();
        getUnlinkedNpcsWithoutGroup.mockResolvedValue({ data: [unlinkedNpc] });
        getNpcsByLinkedPlayers.mockResolvedValue([linkedNpc]);

        await expect(loadPlayerSpaceNpcs(dispatch, [player])).resolves.toBe(true);

        const state = getState();
        expect(getNpcsByLinkedPlayers).toHaveBeenCalledWith(["p1"]);
        expect(state.character.unlinkedNpcsWithoutGroup).toEqual([unlinkedNpc]);
        expect(state.character.linkedNpcs).toEqual([linkedNpc]);
        expect(state.character.npcsLoadedWithoutGroup).toBe(true);
        expect(state.character.lastFetchWithoutGroup).not.toBeNull();
        expect(selectCharactersWithoutGroupNeedsLoad(state)).toBe(false);
    });

    it("edge: while the NPCs are in flight the list is neither loaded nor reloadable (no duplicate request)", () => {
        const { getState } = playersLoadedNpcsPending();

        expect(selectCharactersWithoutGroupNeedsLoad(getState())).toBe(false);
        expect(selectCharactersWithoutGroupIncomplete(getState())).toBe(false);
    });

    it("failure: a failed NPC load keeps the players, shows no list error and leaves the list reloadable", async () => {
        const { dispatch, getState } = playersLoadedNpcsPending();
        getUnlinkedNpcsWithoutGroup.mockRejectedValue(new Error("Network Error"));
        getNpcsByLinkedPlayers.mockResolvedValue([]);

        await expect(loadPlayerSpaceNpcs(dispatch, [player])).resolves.toBe(false);

        const state = getState();
        expect(state.character.charactersWithoutGroup).toEqual([player]);
        expect(state.character.errorWithoutGroup).toBeNull();
        expect(state.character.npcsLoadedWithoutGroup).toBe(false);
        expect(selectCharactersWithoutGroupIncomplete(state)).toBe(true);
        expect(selectCharactersWithoutGroupNeedsLoad(state)).toBe(true);
    });

    it("failure: NavigationService retries a list whose NPC load failed instead of trusting the cached players", async () => {
        getPlayersWithoutGroup.mockResolvedValue({ data: [player], pagination: { totalItems: 1 } });
        getCampaigns.mockResolvedValue({ data: [], totalItems: 0 });
        getUnlinkedNpcsWithoutGroup.mockRejectedValueOnce(new Error("Network Error"));
        getNpcsByLinkedPlayers.mockResolvedValue([linkedNpc]);
        const { dispatch, getState } = makeStore();

        await NavigationService.determinePostLoginDestination("fr", dispatch, getState);
        await vi.waitFor(() => expect(getState().character.loadingNpcsWithoutGroup).toBe(false));
        expect(getState().character.npcsLoadedWithoutGroup).toBe(false);

        getUnlinkedNpcsWithoutGroup.mockResolvedValue({ data: [unlinkedNpc] });
        await NavigationService.determinePlayerSpaceDestination("fr", dispatch, getState);
        await vi.waitFor(() => expect(getState().character.npcsLoadedWithoutGroup).toBe(true));

        expect(getPlayersWithoutGroup).toHaveBeenCalledTimes(2);
        expect(getState().character.unlinkedNpcsWithoutGroup).toEqual([unlinkedNpc]);
    });

    it("aborted: a persisted list whose NPC request never settled is reloaded on next arrival", async () => {
        // State rehydrated after a reload: players cached, loaded mark never set, in-flight flag not persisted.
        getPlayersWithoutGroup.mockResolvedValue({ data: [player], pagination: { totalItems: 1 } });
        getCampaigns.mockResolvedValue({ data: [], totalItems: 0 });
        getUnlinkedNpcsWithoutGroup.mockResolvedValue({ data: [unlinkedNpc] });
        getNpcsByLinkedPlayers.mockResolvedValue([]);
        const { dispatch, getState } = makeStore({
            charactersWithoutGroup: [player],
            npcsLoadedWithoutGroup: false,
            loadingNpcsWithoutGroup: false,
        });
        expect(selectCharactersWithoutGroupIncomplete(getState())).toBe(true);

        await NavigationService.determinePlayerSpaceDestination("fr", dispatch, getState);
        await vi.waitFor(() => expect(getState().character.npcsLoadedWithoutGroup).toBe(true));

        expect(getPlayersWithoutGroup).toHaveBeenCalledTimes(1);
        expect(getState().character.unlinkedNpcsWithoutGroup).toEqual([unlinkedNpc]);
    });

    it("edge: a fully loaded cached list is not reloaded (unchanged cache behavior)", async () => {
        getCampaigns.mockResolvedValue({ data: [], totalItems: 0 });
        const { dispatch, getState } = makeStore({
            charactersWithoutGroup: [player],
            npcsLoadedWithoutGroup: true,
        });

        await NavigationService.determinePlayerSpaceDestination("fr", dispatch, getState);

        expect(getPlayersWithoutGroup).not.toHaveBeenCalled();
        expect(getUnlinkedNpcsWithoutGroup).not.toHaveBeenCalled();
    });
});
