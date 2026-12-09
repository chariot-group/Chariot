import { useState, useEffect, useCallback, useMemo, useRef, type Dispatch, type SetStateAction } from 'react';
import { createInFlightGuard } from '@/lib/inFlightGuard';
import { fetchPlayerSpaceNpcs, loadPlayerSpaceNpcs } from '@/lib/playerSpaceNpcs';
import CharacterService from '@/services/CharacterService';
import {
    isCharacterAccessDeniedError,
    shouldClearCharacterAccessDeniedOnSessionCodeChange,
} from '@/lib/characterAccessError';
import { Character } from '@/types/character';
import { useAppDispatch, useAppSelector, useAppStore } from '@/store/hooks';
import {
    fetchCharactersWithoutGroupStart,
    fetchCharactersWithoutGroupSuccess,
    loadMoreCharactersWithoutGroupStart,
    loadMoreCharactersWithoutGroupSuccess,
    fetchCharactersWithoutGroupFailure,
    selectCharactersWithoutGroup,
    selectCharactersWithoutGroupLoading,
    selectCharactersWithoutGroupLoadingMore,
    selectCharactersWithoutGroupError,
    selectCharactersWithoutGroupHasMore,
    selectCharactersWithoutGroupCurrentPage,
    selectCharactersWithoutGroupLastFetch,
    selectCharactersWithoutGroupNeedsLoad,
    selectCharactersWithoutGroupIncomplete,
    selectLinkedNpcs,
    selectUnlinkedNpcsWithoutGroup,
    setLinkedNpcs,
    setUnlinkedNpcsWithoutGroup,
    clearCharacters,
} from '@/store/slices/characterSlice';
import type { NPC } from '@/types/character';

/**
 * True when refetching an already-loaded sheet (WS sync / local echo) — no full-screen loader.
 */
export function isCharacterSheetBackgroundRefresh(
    loadedCharacterId: string | null | undefined,
    requestedCharacterId: string,
): boolean {
    const loaded = loadedCharacterId?.trim();
    const requested = requestedCharacterId.trim();
    return Boolean(loaded && requested && loaded === requested);
}

/**
 * Whether a failed sheet fetch must surface as an error state (page skeleton / redirect).
 * A failed background refresh keeps the displayed sheet, except on access denial (redirect).
 * @see FR-character-sheet-skeleton, FR-user-cache-isolation
 */
export function shouldReportCharacterFetchError(isBackgroundRefresh: boolean, accessDenied: boolean): boolean {
    return !isBackgroundRefresh || accessDenied;
}

interface UseCharacterReturn {
    character: Character | null;
    loading: boolean;
    error: string | null;
    /** Definitive 403/404 — pages may leave the route (FR-user-cache-isolation). */
    accessDenied: boolean;
    refetch: () => Promise<void>;
    setCharacter: Dispatch<SetStateAction<Character | null>>;
}

interface UsePlayersWithoutGroupReturn {
    characters: Character[];
    linkedNpcs: NPC[];
    unlinkedNpcs: NPC[];
    loading: boolean;
    loadingMore: boolean;
    error: string | null;
    hasMore: boolean;
    loadMoreCharacters: () => Promise<void>;
    refetch: () => Promise<void>;
}

/**
 * Hook pour récupérer un personnage par son ID
 * @param sessionCode — requis côté API pour lire une fiche d’un autre joueur pendant une session
 */
export function useCharacter(characterId: string | null, sessionCode?: string | null): UseCharacterReturn {
    const [character, setCharacter] = useState<Character | null>(null);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const [accessDenied, setAccessDenied] = useState(false);
    const loadedCharacterIdRef = useRef<string | null>(null);
    /** 403/404: stop WS/version retries that would cancel the welcome redirect (FR-user-cache-isolation). */
    const accessDeniedRef = useRef(false);
    const sessionCodeRef = useRef(sessionCode);

    const remoteVersion = useAppSelector((s) =>
        characterId ? ((s.session.characterSheetRemoteVersions ?? {})[characterId] ?? 0) : 0,
    );

    useEffect(() => {
        loadedCharacterIdRef.current = null;
        accessDeniedRef.current = false;
        setAccessDenied(false);
    }, [characterId]);

    /** Access denial always surfaces (redirect); other failures only outside a background refresh. */
    const handleFetchError = useCallback((err: unknown, isBackgroundRefresh: boolean) => {
        const denied = isCharacterAccessDeniedError(err);
        if (denied) {
            accessDeniedRef.current = true;
            setAccessDenied(true);
        }
        if (shouldReportCharacterFetchError(isBackgroundRefresh, denied)) {
            setError(err instanceof Error ? err.message : 'Failed to fetch character');
        }
        console.error('Error fetching character:', err);
    }, []);

    const fetchCharacter = useCallback(async () => {
        if (!characterId) {
            setLoading(false);
            return;
        }

        // Refetching the displayed sheet (e.g. after saving) must not unmount it behind the skeleton:
        // tab state such as the selected spell is kept (FR-character-sheet-skeleton).
        const isBackgroundRefresh = isCharacterSheetBackgroundRefresh(loadedCharacterIdRef.current, characterId);
        try {
            if (!isBackgroundRefresh) {
                setLoading(true);
            }
            setError(null);
            const data = await CharacterService.getCharacterById(characterId, { sessionCode });
            accessDeniedRef.current = false;
            setAccessDenied(false);
            setCharacter(data);
            loadedCharacterIdRef.current = characterId;
        } catch (err) {
            handleFetchError(err, isBackgroundRefresh);
        } finally {
            if (!isBackgroundRefresh) {
                setLoading(false);
            }
        }
    }, [characterId, sessionCode, handleFetchError]);

    /**
     * Chargement initial + rechargement sur synchro WS (`characterSheetRemoteVersions`).
     * Un seul effet évite les courses entre fetch initial et fetch distant.
     */
    useEffect(() => {
        if (!characterId) {
            setLoading(false);
            return;
        }

        // FR-session-combat-navigation: retry when session context appears after a denial without it.
        const previousSessionCode = sessionCodeRef.current;
        if (shouldClearCharacterAccessDeniedOnSessionCodeChange(previousSessionCode, sessionCode)) {
            accessDeniedRef.current = false;
            setAccessDenied(false);
        }
        sessionCodeRef.current = sessionCode;

        // Do not hammer the API / cancel page redirects after a definitive access denial.
        if (accessDeniedRef.current) {
            setLoading(false);
            return;
        }

        let cancelled = false;
        const isBackgroundRefresh = isCharacterSheetBackgroundRefresh(loadedCharacterIdRef.current, characterId);

        void (async () => {
            try {
                if (!isBackgroundRefresh) {
                    setLoading(true);
                }
                setError(null);
                const data = await CharacterService.getCharacterById(characterId, { sessionCode });
                if (!cancelled) {
                    accessDeniedRef.current = false;
                    setAccessDenied(false);
                    setCharacter(data);
                    loadedCharacterIdRef.current = characterId;
                }
            } catch (err) {
                if (!cancelled) {
                    handleFetchError(err, isBackgroundRefresh);
                }
            } finally {
                if (!cancelled && !isBackgroundRefresh) {
                    setLoading(false);
                }
            }
        })();

        return () => {
            cancelled = true;
        };
    }, [characterId, sessionCode, remoteVersion, handleFetchError]);

    return {
        character,
        loading,
        error,
        accessDenied,
        refetch: fetchCharacter,
        setCharacter,
    };
}

/**
 * Hook pour récupérer tous les joueurs sans groupe avec infinite scroll et cache persistant
 */
export function usePlayersWithoutGroup(
    pageSize: number = 10,
    options: {
        autoFetch?: boolean;
        /**
         * Page arrival key (e.g. the pathname): when it changes, a list left without its NPCs
         * (failed / aborted NPC load) is reloaded, players kept on screen (FR-sidebar-navigation).
         */
        reloadIncompleteOn?: string | null;
    } = {},
): UsePlayersWithoutGroupReturn {
    const { autoFetch = true, reloadIncompleteOn } = options;
    const dispatch = useAppDispatch();
    const rawCharacters = useAppSelector(selectCharactersWithoutGroup);
    // Garde-fou rendu : un état persisté antérieur au dedupe côté reducer peut encore contenir des `_id` dupliqués.
    // On dédoublonne ici par sécurité pour éviter l'erreur React "two children with the same key".
    const characters = useMemo<Character[]>(() => {
        if (rawCharacters.length === 0) return rawCharacters;
        const seen = new Set<string>();
        const cleaned: Character[] = [];
        for (const character of rawCharacters) {
            if (!character?._id || seen.has(character._id)) continue;
            seen.add(character._id);
            cleaned.push(character);
        }
        return cleaned.length === rawCharacters.length ? rawCharacters : cleaned;
    }, [rawCharacters]);
    const loading = useAppSelector(selectCharactersWithoutGroupLoading);
    const loadingMorePlayers = useAppSelector(selectCharactersWithoutGroupLoadingMore);
    const [loadMoreInFlight, setLoadMoreInFlight] = useState(false);
    const loadingMore = loadingMorePlayers || loadMoreInFlight;
    const loadMoreGuardRef = useRef(createInFlightGuard());
    const error = useAppSelector(selectCharactersWithoutGroupError);
    const hasMore = useAppSelector(selectCharactersWithoutGroupHasMore);
    const currentPage = useAppSelector(selectCharactersWithoutGroupCurrentPage);
    const lastFetchWithoutGroup = useAppSelector(selectCharactersWithoutGroupLastFetch);
    const needsLoad = useAppSelector(selectCharactersWithoutGroupNeedsLoad);
    const store = useAppStore();
    const linkedNpcs = useAppSelector(selectLinkedNpcs) ?? [];
    const unlinkedNpcs = useAppSelector(selectUnlinkedNpcsWithoutGroup) ?? [];

    /**
     * Récupère la première page des joueurs sans groupe
     */
    const fetchCharacters = useCallback(async () => {
        let players: Character[];
        try {
            dispatch(fetchCharactersWithoutGroupStart());
            const response = await CharacterService.getPlayersWithoutGroup(1, pageSize);
            players = response.data;
            dispatch(fetchCharactersWithoutGroupSuccess({
                characters: players,
                total: response.pagination.totalItems
            }));
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'Failed to fetch characters without group';
            dispatch(fetchCharactersWithoutGroupFailure(errorMessage));
            return;
        }
        // Marks the list loaded only once the NPCs are in; a failure keeps the players and leaves it reloadable.
        await loadPlayerSpaceNpcs(dispatch, players);
    }, [dispatch, pageSize]);

    /**
     * Charge la page suivante des joueurs sans groupe
     */
    const loadMoreCharacters = useCallback(async () => {
        if (loadingMore || !hasMore) return;

        // Busy until the linked NPCs are loaded too, not only the players page (FR-sidebar-navigation)
        await loadMoreGuardRef.current.run(async () => {
            setLoadMoreInFlight(true);
            try {
                dispatch(loadMoreCharactersWithoutGroupStart());
                const nextPage = currentPage + 1;
                const response = await CharacterService.getPlayersWithoutGroup(nextPage, pageSize);
                dispatch(loadMoreCharactersWithoutGroupSuccess({
                    characters: response.data,
                    total: response.pagination.totalItems
                }));
                const { unlinked, linked } = await fetchPlayerSpaceNpcs([...characters, ...response.data]);
                dispatch(setUnlinkedNpcsWithoutGroup(unlinked));
                dispatch(setLinkedNpcs(linked));
            } catch (err) {
                const errorMessage = err instanceof Error ? err.message : 'Failed to load more characters';
                dispatch(fetchCharactersWithoutGroupFailure(errorMessage));
            } finally {
                setLoadMoreInFlight(false);
            }
        });
    }, [dispatch, currentPage, pageSize, loadingMore, hasMore, characters]);

    /**
     * Rafraîchit les données en invalidant le cache
     */
    const refetch = useCallback(async () => {
        dispatch(clearCharacters());
        return fetchCharacters();
    }, [dispatch, fetchCharacters]);

    // Chargement automatique si aucune donnée en cache
    // ⚠️ Cooldown: skip if fetched within last 3 seconds (prevents infinite loops)
    useEffect(() => {
        const now = Date.now();
        const timeSinceLastFetch = lastFetchWithoutGroup ? now - lastFetchWithoutGroup : Infinity;

        // Skip if:
        // - autoFetch is disabled
        // - List fully loaded (players + NPCs) or a load in flight (FR-sidebar-navigation)
        // - Previous error
        // - Fetched within last 3 seconds (cooldown prevents loop)
        if (!autoFetch || !needsLoad || error || timeSinceLastFetch < 3000) {
            return;
        }

        fetchCharacters();
    }, [autoFetch, needsLoad, error, fetchCharacters, lastFetchWithoutGroup]);

    // Page arrival: recover a list left without its NPCs (failed / aborted NPC request). FR-sidebar-navigation.
    // Read from the store, not a render value: only a page change triggers it, never the NPC failure itself.
    useEffect(() => {
        if (reloadIncompleteOn === undefined) return;
        if (!selectCharactersWithoutGroupIncomplete(store.getState())) return;
        void fetchCharacters();
    }, [reloadIncompleteOn, fetchCharacters, store]);

    return {
        characters,
        linkedNpcs,
        unlinkedNpcs,
        loading,
        loadingMore,
        error,
        hasMore,
        loadMoreCharacters,
        refetch,
    };
}
