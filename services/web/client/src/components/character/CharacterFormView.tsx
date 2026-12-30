"use client";

import { replaceCharacterTabInUrl } from "@/lib/characterTabUrl";
import { X, Save } from "lucide-react";
import { Player, NPC } from "@/types/character";
import { useTranslations } from "next-intl";
import { Tabs } from "@/components/ui/tabs";
import React, { useEffect, useCallback } from "react";
import { DEFAULT_GAME_SYSTEM } from "@/constants/gameSystems";
import CharacterTabs, { CharacterTab, tabButtonTone } from "@/components/character/CharacterTabs";
import CharacterTabPanels from "@/components/character/CharacterTabPanels";
import { Button } from "@/components/ui/button";
import { useCharacterForm, CharacterType } from "@/hooks/useCharacterForm";
import { useSearchParams, useRouter, useParams } from "next/navigation";
import { useMemo, useRef } from "react";
import { useFormState } from "react-hook-form";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { takeBuilderReturnPath } from "@/lib/characterBuilder/builderReturn";
import { takeBuilderPhoto } from "@/lib/characterBuilder/builderPhoto";
import guestCharacterService, { guestErrorStatus } from "@/services/GuestCharacterService";
import { trackFunnel } from "@/lib/analytics/funnel";
import { loadPendingGuestSave, savePendingGuestSave } from "@/lib/guest/guestCharacterStorage";
import { useBuilderPhotoState } from "@/hooks/useBuilderPhotoState";
import { MediaAvatarUpload } from "@/components/media/MediaAvatarUpload";
import MediaService from "@/services/MediaService";
import { invalidateMediaAvatarCache } from "@/lib/mediaAvatarCache";
import { clearNpcCodexDraft, clearPlayerCodexDraft, selectNpcCodexDraft, selectPlayerCodexDraft } from "@/store/slices/codexDraftSlice";
import { selectCharactersWithoutGroup, upsertCharacterWithoutGroup, upsertPlayerSpaceNpc } from "@/store/slices/characterSlice";
import { isPlayer } from "@/utils/global.utils";
import { addCharacterToGroup } from "@/store/slices/groupSlice";
import { selectContextMode } from "@/store/slices/environmentSlice";
import {
  isEnterWithModifiers,
  isEnterOwnedElsewhere,
  isEnterWithoutModifiers,
  isModalOverlayOpen,
  isTypingInInputElement,
} from "@/utils/keyboard.utils";
import { toast } from "react-toastify";
import { getCharacterTabsWithErrors, getFirstCharacterTabWithError } from "@/components/character/characterFormErrors";
import { buildCodexImportedCombatStats } from "@/lib/codexImportedCombatStats";

interface CharacterFormViewProps {
  /** Character type: 'players' or 'npcs' */
  characterType: CharacterType;
  /** Group ID for redirecting after creation */
  groupId?: string;
}

const DEFAULT_SAVING_THROWS = {
  strength: 0,
  dexterity: 0,
  constitution: 0,
  intelligence: 0,
  wisdom: 0,
  charisma: 0,
};

const DEFAULT_MASTERIES = {
  athletics: 0,
  acrobatics: 0,
  sleightHand: 0,
  stealth: 0,
  arcana: 0,
  history: 0,
  investigation: 0,
  nature: 0,
  religion: 0,
  animalHandling: 0,
  insight: 0,
  medicine: 0,
  perception: 0,
  survival: 0,
  deception: 0,
  intimidation: 0,
  performance: 0,
  persuasion: 0,
};

const DEFAULT_MASTERIES_ABILITY = {
  strength: false,
  dexterity: false,
  constitution: false,
  intelligence: false,
  wisdom: false,
  charisma: false,
};

/**
 * Reusable character form view for creation
 * Displays tabs with empty form fields for creating a new character
 */
export default function CharacterFormView({ characterType, groupId }: CharacterFormViewProps) {
  const tCreate = useTranslations("characterCreate");
  const tForm = useTranslations("characterForm");
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();
  const reduxNpcCodexDraft = useAppSelector(selectNpcCodexDraft);
  const reduxPlayerCodexDraft = useAppSelector(selectPlayerCodexDraft);
  const contextMode = useAppSelector(selectContextMode);

  const campaignId = params.idCampaign as string;
  const hasPlayerSpaceCharacter = useAppSelector(selectCharactersWithoutGroup).length > 0;
  const resolvedGroupId = groupId || (params.idGroup as string);

  const fromBuilder = searchParams.get("fromBuilder") === "1";

  // Saving a guest sheet to the account: the form creates the character through the guest sheet, so its link (the
  // PDF QR code) then leads to it. @see FR-character-builder-guest — Saving a guest sheet to an account
  const [pendingGuestToken] = React.useState(() =>
    fromBuilder && characterType === "players" && !campaignId && typeof window !== "undefined"
      ? loadPendingGuestSave(window.sessionStorage)
      : null,
  );
  const tGuestSave = useTranslations("guestCharacter.save");
  const createThroughGuestSheet = useMemo(
    () =>
      pendingGuestToken
        ? async (_type: unknown, data: unknown) => {
            try {
              const created = await guestCharacterService.saveToAccount(pendingGuestToken, data);
              savePendingGuestSave(window.sessionStorage, null);
              trackFunnel("guest_sheet_saved");
              return created;
            } catch (error) {
              const status = guestErrorStatus(error);
              if (status === 409 || status === 404) {
                savePendingGuestSave(window.sessionStorage, null);
                throw new Error(tGuestSave(status === 409 ? "alreadySaved" : "notFound"));
              }
              throw new Error(tGuestSave("error"));
            }
          }
        : undefined,
    [pendingGuestToken, tGuestSave],
  );

  // Photo picked in the character builder: shown in the « Personnage » card, uploaded once the character exists.
  // @see FR-ruleset-character-builder — End of the builder (Photo)
  const [hasBuilderPhotoBlock, setHasBuilderPhotoBlock] = React.useState(false);
  const { photo: builderPhoto, setPhotoFile: setBuilderPhotoFile } = useBuilderPhotoState();
  useEffect(() => {
    if (!fromBuilder || characterType !== "players") return;
    // Taken once (a second StrictMode run finds nothing and keeps the photo already taken).
    const file = takeBuilderPhoto();
    if (!file) return;
    setHasBuilderPhotoBlock(true);
    setBuilderPhotoFile(file);
  }, [fromBuilder, characterType, setBuilderPhotoFile]);

  // Lire l'onglet actif depuis l'URL (ou "general" par défaut)
  const activeTab = (searchParams.get("tab") as CharacterTab) || "general";

  // Lire les données pré-remplies depuis l'URL (pour NPC depuis codex)
  const codexDataParam = searchParams.get("codexData");
  const linkedPlayerIdParam =
    contextMode === "player" ? searchParams.get("linkedPlayerId")?.trim() || null : null;

  const npcCodexData = useMemo(() => {
    if (characterType !== "npcs") return null;
    if (reduxNpcCodexDraft) return reduxNpcCodexDraft;
    if (!codexDataParam) return null;
    try {
      return JSON.parse(decodeURIComponent(codexDataParam));
    } catch {
      return null;
    }
  }, [characterType, reduxNpcCodexDraft, codexDataParam]);

  const playerCodexData = characterType === "players" ? reduxPlayerCodexDraft : null;

  // History API, not the router: no server round trip, instant even on 3G (FR-character-detail-view)
  const handleTabChange = useCallback((newTab: string) => {
    replaceCharacterTabInUrl(newTab);
  }, []);

  const defaultSavingThrows = DEFAULT_SAVING_THROWS;
  const defaultMasteries = DEFAULT_MASTERIES;
  const defaultMasteriesAbility = DEFAULT_MASTERIES_ABILITY;
  const defaultNpcSkills = DEFAULT_MASTERIES;

  const npcCodexDefaults = useMemo(() => {
    if (!npcCodexData) return null;
    const combatStats = buildCodexImportedCombatStats(npcCodexData);

    return {
      ...npcCodexData,
      groups: resolvedGroupId ? [resolvedGroupId] : npcCodexData.groups || [],
      stats: {
        ...(npcCodexData.stats || {}),
        ...combatStats,
        skills: {
          ...defaultNpcSkills,
          ...(npcCodexData.stats?.skills || {}),
        },
      },
    };
  }, [npcCodexData, defaultNpcSkills, resolvedGroupId]);

  const playerCodexDefaults = useMemo(() => {
    if (!playerCodexData) return null;
    const combatStats = buildCodexImportedCombatStats(playerCodexData);

    return {
      ...playerCodexData,
      groups: resolvedGroupId ? [resolvedGroupId] : playerCodexData.groups || [],
      class: playerCodexData.class?.length
        ? playerCodexData.class
        : [{ name: "", subclass: "", level: 1, hitDice: 0 }],
      profile: {
        alignment: playerCodexData.profile?.alignment ?? "True Neutral",
        race: playerCodexData.profile?.race ?? "",
        subrace: playerCodexData.profile?.subrace ?? "",
        history: playerCodexData.profile?.history ?? "",
      },
      stats: {
        ...(playerCodexData.stats || {}),
        ...combatStats,
        masteries: {
          ...defaultMasteries,
          ...(playerCodexData.stats?.masteries || {}),
        },
        masteriesAbility: {
          ...defaultMasteriesAbility,
          ...(playerCodexData.stats?.masteriesAbility || {}),
        },
      },
      actions: Array.isArray(playerCodexData.actions) ? playerCodexData.actions : [],
    };
  }, [playerCodexData, defaultMasteries, defaultMasteriesAbility, resolvedGroupId]);

  // Default values for a new character with the group pre-assigned
  const defaultValues =
    characterType === "players"
      ? playerCodexDefaults ?? {
          groups: resolvedGroupId ? [resolvedGroupId] : [],
          class: [{ name: "", subclass: "", level: 1, hitDice: 0 }],
          profile: {
            alignment: "True Neutral",
          },
          stats: {
            savingThrows: defaultSavingThrows,
            senses: [],
            masteries: defaultMasteries,
            masteriesAbility: defaultMasteriesAbility,
          },
        }
      : npcCodexDefaults
        ? {
            ...npcCodexDefaults,
            linkedPlayerId: linkedPlayerIdParam,
          }
        : {
            groups: resolvedGroupId ? [resolvedGroupId] : [],
            profile: {
              alignment: "True Neutral",
            },
            stats: {
              size: "Medium",
              maxHitPoints: 10,
              currentHitPoints: 10,
              tempHitPoints: 0,
              armorClass: 10,
              initiative: 0,
              speed: { walk: 30, climb: 0, swim: 0, fly: 0, burrow: 0 },
              abilityScores: {
                strength: 10,
                dexterity: 10,
                constitution: 10,
                intelligence: 10,
                wisdom: 10,
                charisma: 10,
              },
              languages: [],
              passivePerception: 10,
              savingThrows: defaultSavingThrows,
              skills: defaultNpcSkills,
              senses: [],
            },
            challenge: { challengeRating: 0, experiencePoints: 0 },
            actions: { standard: [], legendary: [], lair: [] },
            hitPointsRoll: "",
            linkedPlayerId: linkedPlayerIdParam,
          };

  // Initialiser le formulaire avec useCharacterForm (characterId = null pour création)
  const { form, onCreate, onCancel, isSaving } = useCharacterForm({
    characterId: null,
    type: characterType,
    defaultValues,
    createCharacter: createThroughGuestSheet,
    onSuccess: async (created) => {
      let createdCharacter = created;
      // The page saved by the character builder is no longer needed once the character exists.
      takeBuilderReturnPath(window.sessionStorage);
      if (builderPhoto) {
        // The character stays created when the photo fails: it can be added from the sheet.
        try {
          const { avatar } = await MediaService.uploadCharacterAvatar(createdCharacter._id, builderPhoto.file);
          invalidateMediaAvatarCache("character", createdCharacter._id);
          createdCharacter = { ...createdCharacter, avatar };
        } catch {
          toast.error(tCreate("photoUploadError"));
        }
      }
      // Redirect to the newly created character's page
      if (campaignId && resolvedGroupId) {
        dispatch(
          addCharacterToGroup({
            groupId: resolvedGroupId,
            character: {
              _id: createdCharacter._id,
              firstname: createdCharacter.firstname,
              lastname: createdCharacter.lastname,
              surname: createdCharacter.surname,
              userId:
                "userId" in createdCharacter && typeof createdCharacter.userId === "string"
                  ? createdCharacter.userId
                  : undefined,
            },
          }),
        );
        router.push(`/campaigns/${campaignId}/groups/${resolvedGroupId}/characters/${createdCharacter._id}`);
      } else {
        dispatch(upsertCharacterWithoutGroup(createdCharacter));
        if (!isPlayer(createdCharacter)) {
          dispatch(upsertPlayerSpaceNpc(createdCharacter as NPC));
        }
        router.push(`/characters/${createdCharacter._id}`);
      }
    },
  });

  const { errors } = useFormState({ control: form.control });
  const tabsWithErrors = useMemo(() => getCharacterTabsWithErrors(errors), [errors]);

  const hasAppliedCodexDefaultsRef = useRef(false);

  useEffect(() => {
    if (characterType === "npcs") {
      if (!npcCodexDefaults) return;
      if (hasAppliedCodexDefaultsRef.current) return;

      hasAppliedCodexDefaultsRef.current = true;
      form.reset({ ...npcCodexDefaults, linkedPlayerId: linkedPlayerIdParam });
      if (reduxNpcCodexDraft) {
        dispatch(clearNpcCodexDraft());
      }
      return;
    }

    if (characterType !== "players") return;
    if (!playerCodexDefaults) return;
    if (hasAppliedCodexDefaultsRef.current) return;

    hasAppliedCodexDefaultsRef.current = true;
    form.reset(playerCodexDefaults);
    if (reduxPlayerCodexDraft) {
      dispatch(clearPlayerCodexDraft());
    }
  }, [
    characterType,
    npcCodexDefaults,
    playerCodexDefaults,
    form,
    reduxNpcCodexDraft,
    reduxPlayerCodexDraft,
    dispatch,
    linkedPlayerIdParam,
  ]);

  // Create a placeholder character object for the tab content components
  // This is needed because the tab components expect a character prop
  const placeholderCharacter =
    characterType === "players"
      ? ({
          _id: "",
          gameSystem: DEFAULT_GAME_SYSTEM,
          firstname: "",
          lastname: "",
          surname: "",
          avatar: "",
          stats: {
            size: "Medium",
            maxHitPoints: 10,
            currentHitPoints: 10,
            tempHitPoints: 0,
            armorClass: 10,
            initiative: 0,
            speed: { walk: 30, climb: 0, swim: 0, fly: 0, burrow: 0 },
            abilityScores: {
              strength: 10,
              dexterity: 10,
              constitution: 10,
              intelligence: 10,
              wisdom: 10,
              charisma: 10,
            },
            languages: [],
            passivePerception: 10,
            savingThrows: { strength: 0, dexterity: 0, constitution: 0, intelligence: 0, wisdom: 0, charisma: 0 },
            skills: {
              athletics: 0,
              acrobatics: 0,
              sleightHand: 0,
              stealth: 0,
              arcana: 0,
              history: 0,
              investigation: 0,
              nature: 0,
              religion: 0,
              animalHandling: 0,
              insight: 0,
              medicine: 0,
              perception: 0,
              survival: 0,
              deception: 0,
              intimidation: 0,
              performance: 0,
              persuasion: 0,
            },
            senses: [],
            proficiencyBonus: 2,
            armors: [],
            weapons: [],
            tools: [],
            masteries: {
              athletics: 0,
              acrobatics: 0,
              sleightHand: 0,
              stealth: 0,
              arcana: 0,
              history: 0,
              investigation: 0,
              nature: 0,
              religion: 0,
              animalHandling: 0,
              insight: 0,
              medicine: 0,
              perception: 0,
              survival: 0,
              deception: 0,
              intimidation: 0,
              performance: 0,
              persuasion: 0,
            },
            masteriesAbility: {
              strength: false,
              dexterity: false,
              constitution: false,
              intelligence: false,
              wisdom: false,
              charisma: false,
            },
          },
          affinities: { resistances: [], immunities: [], vulnerabilities: [] },
          abilities: [],
          spellcasting: [],
          appearance: {},
          background: {},
          treasure: { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0, treasure: "", equipment: "" },
          conditions: {
            blinded: false,
            charmed: false,
            deafened: false,
            frightened: false,
            grappled: false,
            incapacitated: false,
            invisible: false,
            paralyzed: false,
            petrified: false,
            poisoned: false,
            prone: false,
            restrained: false,
            stunned: false,
            unconscious: false,
          },
          groups: [],
          actions: [],
          inspiration: false,
          progression: { level: 1, experience: 0 },
          class: [{ name: "Fighter", subclass: "", level: 1, hitDice: 10 }],
          profile: { alignment: "True Neutral", race: "", subrace: "", history: "" },
          exhaustionLevel: 0,
          deathSaves: { successes: 0, failures: 0 },
        } as Player)
      : ({
          _id: "",
          gameSystem: DEFAULT_GAME_SYSTEM,
          firstname: "",
          lastname: "",
          surname: "",
          avatar: "",
          stats: {
            size: "Medium",
            maxHitPoints: 10,
            currentHitPoints: 10,
            tempHitPoints: 0,
            armorClass: 10,
            initiative: 0,
            speed: { walk: 30, climb: 0, swim: 0, fly: 0, burrow: 0 },
            abilityScores: {
              strength: 10,
              dexterity: 10,
              constitution: 10,
              intelligence: 10,
              wisdom: 10,
              charisma: 10,
            },
            languages: [],
            passivePerception: 10,
            savingThrows: { strength: 0, dexterity: 0, constitution: 0, intelligence: 0, wisdom: 0, charisma: 0 },
            skills: {
              athletics: 0,
              acrobatics: 0,
              sleightHand: 0,
              stealth: 0,
              arcana: 0,
              history: 0,
              investigation: 0,
              nature: 0,
              religion: 0,
              animalHandling: 0,
              insight: 0,
              medicine: 0,
              perception: 0,
              survival: 0,
              deception: 0,
              intimidation: 0,
              performance: 0,
              persuasion: 0,
            },
            senses: [],
          },
          affinities: { resistances: [], immunities: [], vulnerabilities: [] },
          abilities: [],
          spellcasting: [],
          appearance: {},
          background: {},
          treasure: { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0, treasure: "", equipment: "" },
          conditions: {
            blinded: false,
            charmed: false,
            deafened: false,
            frightened: false,
            grappled: false,
            incapacitated: false,
            invisible: false,
            paralyzed: false,
            petrified: false,
            poisoned: false,
            prone: false,
            restrained: false,
            stunned: false,
            unconscious: false,
          },
          groups: [],
          actions: { standard: [], legendary: [], lair: [] },
          challenge: { challengeRating: 0, experiencePoints: 0 },
          profile: { alignment: "True Neutral", type: "", subtype: "" },
        } as NPC);

  const handleCancel = useCallback(() => {
    onCancel();
    // The guest sheet stays unchanged and unsaved (FR-character-builder-guest).
    if (pendingGuestToken) savePendingGuestSave(window.sessionStorage, null);
    // Opened by the character builder: go back to the page shown before the builder, never to the builder.
    // @see FR-ruleset-character-builder — Web builder UI (End of the builder)
    if (fromBuilder) {
      const fallback = campaignId ? `/campaigns/${campaignId}` : "/characters";
      router.replace(takeBuilderReturnPath(window.sessionStorage) ?? fallback);
      return;
    }
    // FR-welcome-onboarding-fallbacks: no player-space character → land on the player fallback, not back on welcome.
    if (characterType === "players" && !campaignId && !hasPlayerSpaceCharacter) {
      router.replace("/characters");
      return;
    }
    router.back();
  }, [onCancel, router, characterType, campaignId, hasPlayerSpaceCharacter, fromBuilder, pendingGuestToken]);

  const handleInvalid = useCallback((errors: Record<string, unknown>) => {
    const firstErrorTab = getFirstCharacterTabWithError(errors);
    if (firstErrorTab && firstErrorTab !== activeTab) {
      handleTabChange(firstErrorTab);
    }
    toast.error(tForm("createError"));
  }, [activeTab, handleTabChange, tForm]);

  useEffect(() => {
    const handleGlobalShortcuts = (event: KeyboardEvent) => {
      // Nested dialogs (e.g. Codex spell search) must consume Escape first.
      // @see FR-character-form-nested-escape
      if (event.key === "Escape") {
        if (isModalOverlayOpen()) return;
        event.preventDefault();
        event.stopPropagation();
        handleCancel();
        return;
      }

      if (!isEnterWithoutModifiers(event) || isTypingInInputElement(event.target)) return;
      if (isEnterOwnedElsewhere(event.target)) return;

      event.preventDefault();
      event.stopPropagation();
      form.handleSubmit(onCreate, handleInvalid)();
    };

    window.addEventListener("keydown", handleGlobalShortcuts, true);

    return () => {
      window.removeEventListener("keydown", handleGlobalShortcuts, true);
    };
  }, [form, handleCancel, handleInvalid, onCreate]);

  const characterFooterActions = (
    <div className="flex w-full min-w-0 flex-row-reverse gap-2 sm:w-auto">
      <Button
        type="submit"
        form="character-create-form"
        disabled={isSaving}
        tabIndex={0}
        variant="accent"
        tone={tabButtonTone(activeTab)}
        className="max-w-full min-w-0"
        aria-label={tCreate("create")}
        aria-busy={isSaving}>
        <Save aria-hidden="true" />
        <span className="truncate">{isSaving ? tCreate("saving") : tCreate("create")}</span>
      </Button>

      <Button
        type="button"
        variant="secondary"
        onClick={handleCancel}
        disabled={isSaving}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            handleCancel();
          }
        }}
        className="max-w-full min-w-0"
        aria-label={tCreate("cancel")}>
        <X aria-hidden="true" />
        <span className="truncate">{tCreate("cancel")}</span>
      </Button>
    </div>
  );

  return (
    <main
      className="flex flex-col flex-1 min-h-0 overflow-hidden"
      id="characterCreateView">
      <form
        id="character-create-form"
        className="flex flex-col flex-1 min-h-0"
        data-pull-to-refresh="off"
        onSubmit={form.handleSubmit(onCreate, handleInvalid)}
        onKeyDown={(event) => {
          if (isEnterWithModifiers(event)) {
            event.preventDefault();
          }
        }}>
        <Tabs
          defaultValue="general"
          value={activeTab}
          onValueChange={handleTabChange}
          className="flex flex-col flex-1 min-h-0 overflow-hidden">
          {/* Navbar des onglets (pas d'en-tête d'identité, cf. FR-character-detail-view) */}
          <div className="shrink-0">
            <div className="mx-auto sm:px-6 md:px-8 px-2 pb-2">
              <CharacterTabs
                activeTab={activeTab}
                tabsWithErrors={tabsWithErrors}
              />
            </div>
          </div>

          {/* Contenu des onglets - scrollable (min-h-0 pour que les enfants h-full / flex-1 se calent sur la hauteur utile) */}
          <div
            id="characterScrollView"
            className="flex flex-1 min-h-0 flex-col overflow-y-auto overflow-x-hidden w-full mx-auto px-4 sm:px-6 md:px-8 py-4 pb-4 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-scrollbar-track [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-thumb]:bg-scrollbar-thumb [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:hover:bg-scrollbar-thumb-hover">
            <CharacterTabPanels
              character={placeholderCharacter}
              form={form}
              isEditing={true}
              generalAvatar={
                hasBuilderPhotoBlock ? (
                  <MediaAvatarUpload
                    scope="character"
                    entityId="new-character"
                    storedValue=""
                    size="sheet"
                    alt={tCreate("photoAlt")}
                    deferUpload
                    previewUrl={builderPhoto?.previewUrl ?? null}
                    onPendingFile={setBuilderPhotoFile}
                    onPendingRemove={() => setBuilderPhotoFile(null)}
                    disabled={isSaving}
                  />
                ) : undefined
              }
            />
          </div>
        </Tabs>

        <div className="shrink-0 border-t border-frame px-4 sm:px-6 md:px-8 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom,0px))]">
          <div className="flex w-full justify-end">{characterFooterActions}</div>
        </div>
      </form>
    </main>
  );
}
