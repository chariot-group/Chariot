import CharacterService from '@/services/CharacterService';
import type { AppDispatch } from '@/store';
import { playerSpaceNpcsFailure, playerSpaceNpcsLoaded } from '@/store/slices/characterSlice';
import type { NPC } from '@/types/character';

/**
 * Récupère les PNJ de l'espace joueur sans toucher au store (lève en cas d'échec).
 */
export async function fetchPlayerSpaceNpcs(
    players: ReadonlyArray<{ _id?: string }>,
): Promise<{ unlinked: NPC[]; linked: NPC[] }> {
    const playerIds = players.map((player) => player._id).filter((id): id is string => Boolean(id));
    const [unlinkedResponse, linked] = await Promise.all([
        CharacterService.getUnlinkedNpcsWithoutGroup(1, 50),
        CharacterService.getNpcsByLinkedPlayers(playerIds),
    ]);
    return { unlinked: (unlinkedResponse.data ?? []) as NPC[], linked: linked ?? [] };
}

/**
 * Charge les PNJ de l'espace joueur (PNJ sans groupe non liés + PNJ liés aux joueurs donnés).
 * Le succès marque la liste « Vos personnages » comme chargée ; un échec (ou un abandon) la laisse
 * non chargée, PJ conservés, pour qu'elle soit rechargée à l'arrivée sur la page suivante (FR-sidebar-navigation).
 *
 * @returns true si les PNJ sont chargés, false sinon (ne lève jamais).
 */
export async function loadPlayerSpaceNpcs(
    dispatch: AppDispatch,
    players: ReadonlyArray<{ _id?: string }>,
): Promise<boolean> {
    try {
        dispatch(playerSpaceNpcsLoaded(await fetchPlayerSpaceNpcs(players)));
        return true;
    } catch {
        dispatch(playerSpaceNpcsFailure());
        return false;
    }
}
