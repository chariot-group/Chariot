import { useEffect, useState } from 'react';
import { useForm, UseFormReturn, FieldValues, useFormState, type DefaultValues, type Resolver } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useTranslations } from 'next-intl';
import { useCharacter } from '@/hooks/useCharacter';
import { useToast } from '@/hooks/useToast';
import CharacterService from '@/services/CharacterService';
import { Player, NPC, Spell } from '@/types/character';
import { createPlayerSchema, createNpcSchema } from '@/schemas/character';
import { makeZodMessages } from '@/lib/zodErrorMap';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { selectIsSessionLaunched, selectSessionCompanionNpcs, upsertSessionCompanionNpc } from '@/store/slices/sessionSlice';
import { upsertCharacterWithoutGroup, upsertPlayerSpaceNpc } from '@/store/slices/characterSlice';
import { withNormalizedLinkedPlayerId } from '@/lib/sessionPlayerCompanions';
import { upsertCharacterInGroups } from '@/store/slices/groupSlice';
import { pruneOrphanSpellSlotsByLevel } from '@/utils/magic.utils';

// Normalise les clés numériques de spellSlotsByUses en "k{n}" pour éviter
// que react-hook-form les interprète comme des indices de tableau.
export const normalizeSpellSlots = (data: unknown): unknown => {
    if (typeof data !== 'object' || data === null || !('spellcasting' in data)) {
        return data;
    }

    const source = data as { spellcasting?: unknown };
    if (!Array.isArray(source.spellcasting)) {
        return data;
    }

    return {
        ...(data as Record<string, unknown>),
        spellcasting: source.spellcasting.map((sc) => {
            if (typeof sc !== 'object' || sc === null || !('spellSlotsByUses' in sc)) {
                return sc;
            }

            const slots = (sc as { spellSlotsByUses?: unknown }).spellSlotsByUses;
            if (typeof slots !== 'object' || slots === null || Array.isArray(slots)) {
                return sc;
            }

            const normalized: Record<string, unknown> = {};
            for (const [k, v] of Object.entries(slots as Record<string, unknown>)) {
                normalized[/^\d+$/.test(k) ? `k${k}` : k] = v;
            }

            return { ...(sc as Record<string, unknown>), spellSlotsByUses: normalized };
        }),
    };
};

/**
 * Type de personnage supporté
 */
export type CharacterType = 'players' | 'npcs';

/**
 * Props du hook useCharacterForm
 */
interface UseCharacterFormProps<TFormValues extends FieldValues = FieldValues> {
    /** ID du personnage (null pour création) */
    characterId: string | null;
    /** Type de personnage (players ou npcs) */
    type: CharacterType;
    /**
     * Données serveur déjà chargées par la page parente (fiche personnage).
     * Si défini avec characterId, évite un second fetch et permet de garder le formulaire
     * aligné après une mise à jour locale (repos court/long, sort, etc.).
     */
    sourceCharacter?: Player | NPC;
    /** Rafraîchissement GET à utiliser avec sourceCharacter (ex. après sauvegarde). */
    refetchCharacter?: () => Promise<void>;
    /** Valeurs par défaut pour la création */
    defaultValues?: Partial<TFormValues>;
    /** Callback après succès de sauvegarde */
    /** May return a promise (e.g. the builder photo uploaded after creation): creation waits for it. */
    onSuccess?: (data: Player | NPC) => void | Promise<void>;
    /** Code session (query) — requis pour la sauvegarde en tant que MJ sur la fiche d’un joueur */
    sessionCode?: string | null;
    /**
     * Creation call replacing `CharacterService.createCharacter` (e.g. saving a guest sheet to the account,
     * FR-character-builder-guest). Its error message is shown as is.
     */
    createCharacter?: (type: CharacterType, data: unknown) => Promise<Player | NPC>;
}

/**
 * Retour du hook useCharacterForm
 */
export interface UseCharacterFormReturn<TFormValues extends FieldValues = FieldValues> {
    /** Instance react-hook-form */
    form: UseFormReturn<TFormValues>;
    /** État de chargement initial */
    isLoading: boolean;
    /** État de sauvegarde */
    isSaving: boolean;
    /** Erreur de chargement */
    error: string | null;
    /** Indicateur de succès */
    success: boolean;
    /** Fonction de mise à jour */
    onUpdate: (data: TFormValues) => Promise<void>;
    /** Fonction de création */
    onCreate: (data: TFormValues) => Promise<void>;
    /** Fonction d'annulation (reset) */
    onCancel: () => void;
    /** Fonction de soumission (détecte automatiquement create/update) */
    onSubmit: (data: TFormValues) => Promise<void>;
    /** Indicateur de mode édition */
    isEditing: boolean;
    /** Setter du mode édition */
    setIsEditing: (value: boolean) => void;
}

/**
 * Hook personnalisé générique pour gérer l'édition des personnages
 * 
 * Centralise la logique commune à tous les onglets de formulaire (General, Combat, Magic, Inventory, History).
 * 
 * ⚠️ IMPORTANT : Ce hook doit être appelé UNE SEULE FOIS au niveau du composant parent
 * qui gère les onglets. L'instance `form` retournée doit être PARTAGÉE entre tous les onglets
 * via props. Ne PAS appeler ce hook dans chaque onglet séparément.
 * 
 * Les modifications faites dans différents onglets s'accumulent dans le formulaire unique.
 * La validation et la soumission concernent le formulaire COMPLET, pas par section.
 * 
 * @example
 * // ✅ CORRECT : Appel unique au niveau parent (schéma déduit automatiquement)
 * function CharacterPage({ characterId }) {
 *   const { form, onSubmit } = useCharacterForm({
 *     characterId: characterId,
 *     type: 'players', // Le schéma CreatePlayerSchema est déduit automatiquement
 *   });
 * 
 *   return (
 *     <form onSubmit={form.handleSubmit(onSubmit)}>
 *       {activeTab === 'general' && <GeneralTab form={form} />}
 *       {activeTab === 'combat' && <CombatTab form={form} />}
 *       <button type="submit">Save All Changes</button>
 *     </form>
 *   );
 * }
 * 
 * @example
 * // ✅ AVEC schéma custom (optionnel, pour validation spécifique)
 * const CustomSchema = CreatePlayerSchema.pick({ firstname: true, lastname: true });
 * const { form } = useCharacterForm({
 *   characterId: '123',
 *   type: 'players',
 *   schema: CustomSchema, // Surcharge le schéma par défaut
 * });
 * 
 * @example
 * // ❌ INCORRECT : Ne PAS appeler dans chaque onglet
 * function GeneralTab() {
 *   const { form } = useCharacterForm(...); // ❌ Crée un formulaire séparé
 *   // Les modifications seront perdues au changement d'onglet
 * }
 * 
 * @template TFormValues - Type des valeurs du formulaire
 * @param props - Configuration du hook
 * @returns Objet contenant les états et fonctions de gestion du formulaire
 */
export function useCharacterForm<TFormValues extends FieldValues = FieldValues>({
    characterId,
    type,
    sourceCharacter,
    refetchCharacter,
    defaultValues = {} as Partial<TFormValues>,
    onSuccess,
    sessionCode,
    createCharacter,
}: UseCharacterFormProps<TFormValues>): UseCharacterFormReturn<TFormValues> {
    // États
    const [isSaving, setIsSaving] = useState(false);
    const [success, setSuccess] = useState(false);
    const [isEditing, setIsEditing] = useState<boolean>(false);


    // Hooks
    const fetchOwn = characterId != null && sourceCharacter === undefined;
    const {
        character: fetchedCharacter,
        loading: isLoading,
        error,
        refetch: refetchInternal,
    } = useCharacter(fetchOwn ? characterId : null, sessionCode ?? undefined);
    const character = sourceCharacter ?? fetchedCharacter;
    const refetch = refetchCharacter ?? refetchInternal;
    const toast = useToast();
    const dispatch = useAppDispatch();
    const isSessionLaunched = useAppSelector(selectIsSessionLaunched);
    const sessionCompanionNpcs = useAppSelector(selectSessionCompanionNpcs);
    const t = useTranslations('characterForm');
    const tZod = useTranslations('zodErrors');

    // Créer les messages Zod traduits
    const zm = makeZodMessages(tZod);

    // Déduction automatique du schéma selon le type si non fourni
    const resolvedSchema = (type === 'players' ? createPlayerSchema(zm) : createNpcSchema(zm)) as unknown as z.ZodType<TFormValues, TFormValues>;

    // Initialisation du formulaire avec react-hook-form et zodResolver
    const form = useForm<TFormValues>({
        // The generic form type is chosen by the caller; the schema is resolved at runtime.
        resolver: zodResolver(resolvedSchema) as unknown as Resolver<TFormValues>,
        defaultValues: defaultValues as DefaultValues<TFormValues>,
        mode: 'onChange',
        shouldUnregister: false, // 🐛 FIX: Conserve les valeurs des champs même quand ils sont démontés
    });

    const { isDirty } = useFormState({ control: form.control });

    // Chargement / resync depuis le serveur (ne pas écraser des changements locaux non sauvegardés)
    useEffect(() => {
        if (!character || !characterId) return;
        if (isDirty) return;
        form.reset(normalizeSpellSlots(character) as TFormValues);
    }, [character, characterId, form, isDirty]);

    const sanitizeCharacterFormData = (data: TFormValues): TFormValues & { groups?: unknown[] } => {
        const sanitizedData = { ...data } as TFormValues & { groups?: unknown[]; stats?: unknown };

        if (sanitizedData.groups && Array.isArray(sanitizedData.groups)) {
            sanitizedData.groups = sanitizedData.groups.map((group) =>
                typeof group === 'object' && group !== null && '_id' in group
                    ? (group as { _id: string })._id
                    : group
            );
        }

        if (typeof sanitizedData.stats === 'object' && sanitizedData.stats !== null) {
            const stats = { ...(sanitizedData.stats as Record<string, unknown>) };
            if (Array.isArray(stats.senses)) {
                stats.senses = stats.senses
                    .filter((sense): sense is Record<string, unknown> => typeof sense === 'object' && sense !== null)
                    .map((sense) => {
                        const name = typeof sense.name === 'string' ? sense.name.trim() : '';
                        return { ...sense, name };
                    })
                    .filter((sense) => sense.name.length > 0);
            }
            sanitizedData.stats = stats;
        }

        // Apply counterMax default (1) for abilities left empty during editing
        for (const key of ['abilities', 'traits'] as const) {
            const arr = (sanitizedData as Record<string, unknown>)[key];
            if (Array.isArray(arr)) {
                (sanitizedData as Record<string, unknown>)[key] = arr.map((a: unknown) => {
                    if (typeof a !== 'object' || a === null) return a;
                    const ab = a as Record<string, unknown>;
                    if (
                        ab.hasCounter &&
                        (ab.counterMax === undefined || ab.counterMax === null || ab.counterMax === '')
                    ) {
                        return { ...ab, counterMax: 1 };
                    }
                    return ab;
                });
            }
        }

        const spellcasting = (sanitizedData as Record<string, unknown>).spellcasting;
        if (Array.isArray(spellcasting)) {
            (sanitizedData as Record<string, unknown>).spellcasting = spellcasting.map((sc: unknown) => {
                if (typeof sc !== 'object' || sc === null) return sc;
                const row = sc as Record<string, unknown>;
                const byLevel = row.spellSlotsByLevel;
                if (!byLevel || typeof byLevel !== 'object' || Array.isArray(byLevel)) return sc;

                const nextByLevel: Record<string, { total: number; used: number }> = {};
                for (const [levelKey, slot] of Object.entries(byLevel as Record<string, unknown>)) {
                    if (typeof slot !== 'object' || slot === null) continue;
                    const s = slot as Record<string, unknown>;
                    const totalRaw = s.total;
                    const totalEmpty =
                        totalRaw === undefined || totalRaw === null || totalRaw === '';
                    const parsedTotal = totalEmpty ? 1 : Number(totalRaw);
                    const total =
                        Number.isFinite(parsedTotal) && parsedTotal >= 1 ? Math.floor(parsedTotal) : 1;

                    const usedRaw = s.used;
                    const usedEmpty = usedRaw === undefined || usedRaw === null || usedRaw === '';
                    const parsedUsed = usedEmpty ? 0 : Number(usedRaw);
                    const used =
                        Number.isFinite(parsedUsed) && parsedUsed >= 0 ? Math.floor(parsedUsed) : 0;

                    nextByLevel[levelKey] = { total, used: Math.min(used, total) };
                }
                // FR-magic-spell-level-categories: drop slot keys with no spell at that level
                const spells = Array.isArray(row.spells) ? (row.spells as Spell[]) : [];
                const prunedByLevel = pruneOrphanSpellSlotsByLevel(nextByLevel, spells);
                return { ...row, spellSlotsByLevel: prunedByLevel };
            });
        }

        return sanitizedData as TFormValues & { groups?: unknown[] };
    };

    /**
     * Fonction de création d'un nouveau personnage
     */
    const onCreate = async (data: TFormValues): Promise<void> => {
        console.log('Creating character with data:');
        form.clearErrors();
        const isValid = await form.trigger(undefined, { shouldFocus: true });
        if (!isValid) {
            toast.error(t('createError'));
            return;
        }

        try {
            setIsSaving(true);
            setSuccess(false);

            const sanitizedData = sanitizeCharacterFormData(data);

            if (type === 'players' && !isSessionLaunched) {
                delete (sanitizedData as Record<string, unknown>).exhaustionLevel;
                delete (sanitizedData as Record<string, unknown>).inspiration;
            }

            // Transformer les données avec le schéma Zod (convertit les strings numériques en numbers)
            const parsedData = await resolvedSchema.parseAsync(sanitizedData);

            const createdCharacter = createCharacter
                ? await createCharacter(type, parsedData)
                : await CharacterService.createCharacter(type, parsedData);

            toast.success(t('createSuccess'));
            setSuccess(true);
            setIsEditing(false);

            if (onSuccess) {
                await onSuccess(createdCharacter);
            }

            // Réinitialiser le formulaire avec les données créées
            form.reset(normalizeSpellSlots(createdCharacter) as TFormValues);
        } catch (err) {
            console.error('Error creating character:', err);
            const errorMessage = err instanceof Error ? err.message : t('createError');
            toast.error(errorMessage);
            setSuccess(false);
        } finally {
            setIsSaving(false);
        }
    };

    /**
     * Fonction de mise à jour d'un personnage existant
     */
    const onUpdate = async (data: TFormValues): Promise<void> => {
        if (!characterId) {
            toast.error(t('missingId'));
            return;
        }

        try {
            setIsSaving(true);
            setSuccess(false);

            // Valider le formulaire avant de poursuivre (tous les champs)
            form.clearErrors();
            const isValid = await form.trigger(undefined, { shouldFocus: true });
            if (!isValid) {
                toast.error(t('updateError'));
                setIsSaving(false);
                return;
            }

            const sanitizedData = sanitizeCharacterFormData(data);

            if (type === 'players' && !isSessionLaunched) {
                delete (sanitizedData as Record<string, unknown>).exhaustionLevel;
                delete (sanitizedData as Record<string, unknown>).inspiration;
            }

            // Transformer les données avec le schéma Zod (convertit les strings numériques en numbers)
            const parsedData = await resolvedSchema.parseAsync(sanitizedData);
            const updatePayload = { ...(parsedData as Record<string, unknown>) };
            if (type === 'npcs' && sessionCode?.trim()) {
                delete updatePayload.linkedPlayerId;
            }

            const updatedCharacter = await CharacterService.updateCharacter(
                type,
                characterId,
                updatePayload as Partial<Player> | Partial<NPC>,
                sessionCode,
            );

            const updatedCharacterWithUserId = updatedCharacter as Player | NPC | (Player | NPC & { userId?: string });
            const userId = 'userId' in updatedCharacterWithUserId ? updatedCharacterWithUserId.userId : undefined;

            // Keep sidebar lists synchronized after update (name/group display).
            dispatch(upsertCharacterWithoutGroup(updatedCharacter));
            if (!('progression' in updatedCharacter)) {
                const updatedNpc = updatedCharacter as NPC;
                dispatch(upsertPlayerSpaceNpc(updatedNpc));
                if (
                    sessionCode?.trim() &&
                    sessionCompanionNpcs.some((npc) => npc._id === updatedNpc._id)
                ) {
                    dispatch(upsertSessionCompanionNpc(withNormalizedLinkedPlayerId(updatedNpc)));
                }
            }
            dispatch(upsertCharacterInGroups({
                _id: updatedCharacter._id,
                firstname: updatedCharacter.firstname,
                lastname: updatedCharacter.lastname,
                surname: updatedCharacter.surname,
                userId,
                avatar: updatedCharacter.avatar,
            }));

            // Re-baseline the form on the saved character: no pending change after save,
            // and server resyncs (blocked while dirty) apply again. @see FR-character-detail-view
            form.reset(normalizeSpellSlots(updatedCharacter) as TFormValues);

            toast.success(t('updateSuccess'));
            setSuccess(true);
            setIsEditing(false);

            if (onSuccess) {
                onSuccess(updatedCharacter);
            }

            // Rafraîchir les données
            await refetch();
        } catch (err) {
            console.error('Error updating character:', err);
            const errorMessage = err instanceof Error ? err.message : t('updateError');
            toast.error(errorMessage);
            setSuccess(false);
        } finally {
            setIsSaving(false);
        }
    };

    /**
     * Fonction d'annulation - réinitialise le formulaire
     */
    const onCancel = (): void => {
        if (character && characterId) {
            form.reset(normalizeSpellSlots(character) as TFormValues);
            toast.info(t('changesCancelled'));
        } else {
            form.reset(defaultValues as TFormValues);
            toast.info(t('changesCancelled'));
        }
        setSuccess(false);
    };

    /**
     * Fonction de soumission automatique (détecte create vs update)
     */
    const onSubmit = async (data: TFormValues): Promise<void> => {
        if (characterId) {
            await onUpdate(data);
        } else {
            await onCreate(data);
        }
    };

    return {
        form,
        isLoading,
        isSaving,
        error,
        success,
        onUpdate,
        onCreate,
        onCancel,
        onSubmit,
        isEditing,
        setIsEditing,
    };
}
