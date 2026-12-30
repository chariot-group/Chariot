"use client";

import { replaceCharacterTabInUrl } from "@/lib/characterTabUrl";
import { SquarePen, X, Save, FileDown } from "lucide-react";
import { Player, NPC } from "@/types/character";
import { useTranslations } from "next-intl";
import EditCharacterLabel from "@/components/character/EditCharacterLabel";
import { DisabledTrigger } from "@/components/ui/disabled-trigger";
import { Tabs } from "@/components/ui/tabs";
import React, { useEffect, useMemo, useState } from "react";
import CharacterTabs, { CharacterTab, tabsForCharacterSheet } from "@/components/character/CharacterTabs";
import CharacterTabPanels from "@/components/character/CharacterTabPanels";
import { isPlayer } from "@/utils/global.utils";
import { useAppSelector } from "@/store/hooks";
import { selectContextMode } from "@/store/slices/environmentSlice";
import { selectIsSessionLaunched, selectSessionCode, selectSessionParticipants } from "@/store/slices/sessionSlice";
import { selectUser } from "@/store/slices/userSlice";
import UserService from "@/services/UserService";
import { formatSessionParticipantUserLabel } from "@/lib/formatSessionParticipantUserLabel";
import { Button } from "@/components/ui/button";
import { useCharacterForm, CharacterType } from "@/hooks/useCharacterForm";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { InfoTooltip } from "@/components/ui/info-tooltip";
import {
  isEnterWithModifiers,
  isEnterOwnedElsewhere,
  isEnterWithoutModifiers,
  isModalOverlayOpen,
  isTypingInInputElement,
} from "@/utils/keyboard.utils";
import { useToast } from "@/hooks/useToast";
import { useFormState } from "react-hook-form";
import { getCharacterTabsWithErrors, getFirstCharacterTabWithError } from "@/components/character/characterFormErrors";
import { CombatBanner } from "@/components/character/CombatBanner";
import { MediaAvatar } from "@/components/media/MediaAvatar";
import { MediaAvatarUpload } from "@/components/media/MediaAvatarUpload";
import MediaService from "@/services/MediaService";
import { invalidateMediaAvatarCache } from "@/lib/mediaAvatarCache";
import { emitCharacterSheetUpdated } from "@/lib/sessionCharacterSyncBridge";
import { getSessionSnapshotForBroadcast } from "@/lib/sessionSnapshot";
import { LazyExportCharacterSheetPdfDialog } from "@/components/lazy/lazyDialogs";
import { cn } from "@/lib/utils";
import CharacterService from "@/services/CharacterService";
import { characterDisplayName as formatCharacterName } from "@/lib/duplicateName";
import { NpcLinkedPlayerFooterLink } from "@/components/character/NpcLinkedPlayerFooterLink";
import { linkedPlayerIdOf } from "@/lib/npcPlayerLink";
import { isPlayerOnSessionRoster } from "@/lib/sessionPlayerCompanions";
import { buildSessionCharacterHref } from "@/lib/sessionInAppNavigation";
import { useLevelUpStatus } from "@/hooks/useLevelUpStatus";
import levelUpService from "@/services/LevelUpService";
import { hasLevelUpMenu, LevelUpEditButton, nextLevelOf } from "@/components/character/levelUp/LevelUpEditButton";
import { LevelUpPreviewDialog } from "@/components/character/levelUp/LevelUpPreviewDialog";
import { levelUpBuilderPath } from "@/lib/characterBuilder/builderRoutes";
interface CharacterDetailViewProps {
  character: Player | NPC;
  /** GET personnage (même source que la page) pour resync après sauvegarde si besoin. */
  refetchCharacter?: () => Promise<void>;
  /** Sans argument : rechargement complet (ex. après sauvegarde). Avec personnage : mise à jour locale sans recharger toute la page. */
  onCharacterUpdate?: (updated?: Player | NPC) => void;
}


/**
 * FR-session-combat-navigation — sheet footer buttons on very small screens (below 480px): each one takes
 * an equal share of the width (e.g. Export | Edit 50/50); from 480px they keep their natural width.
 */
const FOOTER_ACTION_FILL_CLASS = "flex-1 basis-0 min-[480px]:flex-none min-[480px]:basis-auto";
/** Inner element of a wrapped footer button (export inside its wrapper / tooltip): fills its share. */
const FOOTER_ACTION_FILL_INNER_CLASS = "w-full min-[480px]:w-auto";

export default function CharacterDetailView({
  character,
  refetchCharacter,
  onCharacterUpdate,
}: CharacterDetailViewProps) {
  const t = useTranslations("characterDetail");
  const tForm = useTranslations("characterForm");
  const toast = useToast();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isSessionLaunched = useAppSelector(selectIsSessionLaunched);
  const contextMode = useAppSelector(selectContextMode);
  const currentUser = useAppSelector(selectUser);
  const sessionCodeRedux = useAppSelector(selectSessionCode);
  const participants = useAppSelector(selectSessionParticipants);
  const sessionCodeFromUrl = searchParams.get("sessionCode");
  const currentUserKeycloakId = currentUser?.keycloakId ?? null;

  const isSessionGmUser = Boolean(
    currentUserKeycloakId &&
    participants.some(
      (participant) => participant.userId === currentUserKeycloakId && participant.status === "gameMaster",
    ),
  );

  const sessionCodeActive = sessionCodeFromUrl ?? sessionCodeRedux ?? null;
  const sessionCodeForMedia = sessionCodeActive;
  const isSessionGmEditContext = Boolean(isSessionLaunched && isSessionGmUser && sessionCodeActive);

  const isAssignedSessionPlayer = isPlayer(character) && isPlayerOnSessionRoster(participants, character._id);

  const isSessionCompanionNpc =
    !isPlayer(character) &&
    Boolean(linkedPlayerIdOf(character)) &&
    isPlayerOnSessionRoster(participants, linkedPlayerIdOf(character) ?? "");

  const isForeignOwnedSheet =
    currentUserKeycloakId != null && character.createdBy != null && character.createdBy !== currentUserKeycloakId;

  const isGmViewingPlayerSheet =
    isSessionGmUser && isPlayer(character) && (isForeignOwnedSheet || isAssignedSessionPlayer);
  const isGmViewingNpcSheet = isSessionGmUser && !isPlayer(character) && (isForeignOwnedSheet || isSessionCompanionNpc);

  const playedBySubjectId = isGmViewingPlayerSheet && character.createdBy != null ? String(character.createdBy) : null;

  const [resolvedPlayedBy, setResolvedPlayedBy] = useState<{
    createdByKey: string;
    label: string;
  } | null>(null);
  const [linkedPlayer, setLinkedPlayer] = useState<Player | null>(null);

  const playedByLabel =
    playedBySubjectId != null && resolvedPlayedBy != null && resolvedPlayedBy.createdByKey === playedBySubjectId
      ? resolvedPlayedBy.label
      : null;

  const canEditAsGm =
    isSessionGmEditContext && (isForeignOwnedSheet || isAssignedSessionPlayer || isSessionCompanionNpc);

  const showEditControls = !isForeignOwnedSheet || canEditAsGm;

  // FR-character-level-up-draft — Entry point: only the owner of a Player gets the level-up menu (never a GM).
  const isOwnPlayerSheet = isPlayer(character) && currentUserKeycloakId != null && !isForeignOwnedSheet;
  const levelUp = useLevelUpStatus(character._id, isOwnPlayerSheet);
  const tLevelUp = useTranslations("characterDetail.levelUp");
  const [levelUpPreviewOpen, setLevelUpPreviewOpen] = useState(false);
  const levelUpArrowRef = React.useRef<HTMLButtonElement>(null);
  const characterLevel = isPlayer(character) ? character.progression?.level : undefined;
  const reloadLevelUp = levelUp.reload;
  // A level edited by hand changes what the menu offers (FR-character-level-up-draft — Draft, stale).
  useEffect(() => {
    if (isOwnPlayerSheet) reloadLevelUp();
  }, [characterLevel, isOwnPlayerSheet, reloadLevelUp]);
  const levelUpReady = Boolean(levelUp.status?.draft && !levelUp.status.draft.stale && !levelUp.status.unavailableReason);
  const openLevelUpBuilder = React.useCallback(() => {
    router.push(levelUpBuilderPath(pathname));
  }, [router, pathname]);
  const deleteLevelUpDraft = React.useCallback(async () => {
    try {
      await levelUpService.deleteDraft(character._id);
      toast.success(tLevelUp("deleted"));
      reloadLevelUp();
    } catch {
      toast.error(tLevelUp("deleteError"));
    }
  }, [character._id, toast, tLevelUp, reloadLevelUp]);

  const showSessionGmCompanionsTab = Boolean(isPlayer(character) && isSessionGmEditContext && isAssignedSessionPlayer);

  const isPlayerSpace = contextMode === "player";
  const availableTabs = tabsForCharacterSheet(isPlayer(character), isPlayerSpace, showSessionGmCompanionsTab);
  const requestedTab = (searchParams.get("tab") as CharacterTab) || "general";
  const activeTab = availableTabs.includes(requestedTab) ? requestedTab : "general";

  // History API, not the router: no server round trip, instant even on 3G (FR-character-detail-view)
  const handleTabChange = React.useCallback((newTab: string) => {
    replaceCharacterTabInUrl(newTab);
  }, []);

  // Déterminer le type de personnage
  const characterType: CharacterType = isPlayer(character) ? "players" : "npcs";

  // Initialiser le formulaire avec useCharacterForm
  const { form, onUpdate, onCancel, isEditing, setIsEditing, isSaving } = useCharacterForm({
    characterId: character._id,
    type: characterType,
    sourceCharacter: character,
    refetchCharacter,
    sessionCode: sessionCodeForMedia,
    onSuccess: () => {
      // Rafraîchir les données du parent après la mise à jour
      if (onCharacterUpdate) {
        onCharacterUpdate();
      }
    },
  });

  // Abonnement explicite (sinon isDirty ne met pas à jour le footer quand seuls des champs imbriqués changent, ex. abilities)
  const { errors, isDirty } = useFormState({ control: form.control });
  const tabsWithErrors = useMemo(() => getCharacterTabsWithErrors(errors), [errors]);

  const [pendingAvatarFile, setPendingAvatarFile] = React.useState<File | null>(null);
  const [pendingAvatarRemove, setPendingAvatarRemove] = React.useState(false);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = React.useState<string | null>(null);
  const [isAvatarCommitting, setIsAvatarCommitting] = React.useState(false);
  const isAvatarDirty = pendingAvatarFile !== null || pendingAvatarRemove;
  const hasPendingChanges = isDirty || isAvatarDirty;

  const resetAvatarDraft = React.useCallback(() => {
    if (avatarPreviewUrl) {
      URL.revokeObjectURL(avatarPreviewUrl);
    }
    setAvatarPreviewUrl(null);
    setPendingAvatarFile(null);
    setPendingAvatarRemove(false);
  }, [avatarPreviewUrl]);

  const handlePendingAvatarFile = React.useCallback(
    (file: File) => {
      if (avatarPreviewUrl) {
        URL.revokeObjectURL(avatarPreviewUrl);
      }
      setPendingAvatarFile(file);
      setPendingAvatarRemove(false);
      setAvatarPreviewUrl(URL.createObjectURL(file));
    },
    [avatarPreviewUrl],
  );

  const handlePendingAvatarRemove = React.useCallback(() => {
    if (avatarPreviewUrl) {
      URL.revokeObjectURL(avatarPreviewUrl);
    }
    setPendingAvatarFile(null);
    setPendingAvatarRemove(true);
    setAvatarPreviewUrl(null);
  }, [avatarPreviewUrl]);

  const handleCharacterSave = React.useCallback(
    async (data: Parameters<typeof onUpdate>[0]) => {
      form.clearErrors();
      const isValid = await form.trigger(undefined, { shouldFocus: true });
      if (!isValid) {
        toast.error(tForm("updateError"));
        return;
      }

      let avatarChanged = false;
      let newAvatar = character.avatar;

      try {
        if (pendingAvatarFile) {
          setIsAvatarCommitting(true);
          const result = await MediaService.uploadCharacterAvatar(
            character._id,
            pendingAvatarFile,
            sessionCodeForMedia,
          );
          newAvatar = result.avatar;
          avatarChanged = true;
          invalidateMediaAvatarCache("character", character._id);
        } else if (pendingAvatarRemove && character.avatar?.trim()) {
          setIsAvatarCommitting(true);
          const result = await MediaService.deleteCharacterAvatar(character._id, sessionCodeForMedia);
          newAvatar = result.avatar;
          avatarChanged = true;
          invalidateMediaAvatarCache("character", character._id);
        }

        if (avatarChanged) {
          form.setValue("avatar", newAvatar ?? "");
          if (onCharacterUpdate) {
            onCharacterUpdate({ ...character, avatar: newAvatar });
          }
        }

        const updatePayload = { ...data } as Record<string, unknown>;
        delete updatePayload.avatar;

        await onUpdate(updatePayload as Parameters<typeof onUpdate>[0]);

        resetAvatarDraft();

        if (avatarChanged) {
          const snap = getSessionSnapshotForBroadcast();
          if (snap) {
            emitCharacterSheetUpdated(snap.code, character._id, {
              linkedPlayerId: linkedPlayerIdOf(character),
            });
          }
        }
      } catch {
        toast.error(tForm("updateError"));
      } finally {
        setIsAvatarCommitting(false);
      }
    },
    [
      character,
      form,
      onCharacterUpdate,
      onUpdate,
      pendingAvatarFile,
      pendingAvatarRemove,
      resetAvatarDraft,
      sessionCodeForMedia,
      tForm,
      toast,
    ],
  );

  const handleCancelEditor = React.useCallback(() => {
    resetAvatarDraft();
    onCancel();
    setIsEditing(false);
  }, [onCancel, resetAvatarDraft, setIsEditing]);

  React.useEffect(() => {
    return () => {
      if (avatarPreviewUrl) {
        URL.revokeObjectURL(avatarPreviewUrl);
      }
    };
  }, [avatarPreviewUrl]);

  const editingAvatarStoredValue = pendingAvatarRemove ? "" : form.watch("avatar") || character.avatar;

  const displayedAvatarStoredValue = form.watch("avatar") || character.avatar;

  const avatarAlt = formatCharacterName(character) || t("placeholder.noImage");

  const handleInvalid = React.useCallback(
    (errors: Record<string, unknown>) => {
      const firstErrorTab = getFirstCharacterTabWithError(errors);
      if (firstErrorTab && firstErrorTab !== activeTab) {
        handleTabChange(firstErrorTab);
      }
      toast.error(tForm("updateError"));
    },
    [activeTab, handleTabChange, tForm, toast],
  );

  useEffect(() => {
    if (!playedBySubjectId) {
      return;
    }
    let cancelled = false;
    void UserService.getUserById(playedBySubjectId, sessionCodeForMedia)
      .then((u) => {
        if (!cancelled) {
          const label = formatSessionParticipantUserLabel(u);
          if (label) {
            setResolvedPlayedBy({ createdByKey: playedBySubjectId, label });
          }
        }
      })
      .catch(() => {
        if (!cancelled) {
          setResolvedPlayedBy(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [playedBySubjectId, sessionCodeForMedia]);

  const npcLinkedPlayerId = !isPlayer(character) ? linkedPlayerIdOf(character) : null;
  const showLinkedPlayerFooter = Boolean(
    npcLinkedPlayerId && (isPlayerSpace || (isGmViewingNpcSheet && isSessionGmEditContext)),
  );

  useEffect(() => {
    if (!showLinkedPlayerFooter || !npcLinkedPlayerId) {
      setLinkedPlayer(null);
      return;
    }
    let cancelled = false;
    CharacterService.getCharacterById(npcLinkedPlayerId, { sessionCode: sessionCodeForMedia })
      .then((fetched) => {
        if (!cancelled && isPlayer(fetched)) {
          setLinkedPlayer(fetched);
        }
      })
      .catch(() => {
        if (!cancelled) setLinkedPlayer(null);
      });
    return () => {
      cancelled = true;
    };
  }, [npcLinkedPlayerId, sessionCodeForMedia, showLinkedPlayerFooter]);

  useEffect(() => {
    if (!showEditControls && isEditing) {
      handleCancelEditor();
    }
  }, [showEditControls, isEditing, handleCancelEditor]);

  // Si on arrive avec mode=edit (création depuis la sidebar, ou autre lien), ouvrir directement en édition
  useEffect(() => {
    const mode = searchParams.get("mode");
    if (mode === "edit" && showEditControls) {
      setIsEditing(true);
    }
    if (mode === "edit" && !showEditControls) {
      setIsEditing(false);
      const params = new URLSearchParams(searchParams.toString());
      params.delete("mode");
      router.replace(`?${params.toString()}`, { scroll: false });
    }
  }, [searchParams, setIsEditing, showEditControls, router]);

  useEffect(() => {
    const handleGlobalShortcuts = (event: KeyboardEvent) => {
      // Nested dialogs (e.g. Codex spell search) must consume Escape first.
      // @see FR-character-form-nested-escape
      if (event.key === "Escape" && isEditing) {
        if (isModalOverlayOpen()) return;
        event.preventDefault();
        event.stopPropagation();
        handleCancelEditor();
        return;
      }

      if (!isEditing || !isEnterWithoutModifiers(event) || isTypingInInputElement(event.target)) return;
      if (!hasPendingChanges || isEnterOwnedElsewhere(event.target)) return;

      event.preventDefault();
      event.stopPropagation();
      form.handleSubmit(handleCharacterSave, handleInvalid)();
    };

    window.addEventListener("keydown", handleGlobalShortcuts, true);

    return () => {
      window.removeEventListener("keydown", handleGlobalShortcuts, true);
    };
  }, [form, handleCharacterSave, handleCancelEditor, handleInvalid, hasPendingChanges, isEditing]);

  const [isExportPdfDialogOpen, setIsExportPdfDialogOpen] = React.useState(false);
  const isNpcPdfExportDisabled = !isPlayer(character);

  const exportPdfButton = (
    <Button
      type="button"
      variant="secondary"
      align="start"
      onClick={() => {
        if (isNpcPdfExportDisabled) return;
        setIsExportPdfDialogOpen(true);
      }}
      disabled={isNpcPdfExportDisabled}
      className={cn(
        "max-w-full min-w-0",
        FOOTER_ACTION_FILL_INNER_CLASS,
        isNpcPdfExportDisabled && "pointer-events-none",
      )}
      aria-label={isNpcPdfExportDisabled ? t("pdfExport.npcComingSoonAria") : t("pdfExport.exportAria")}
      aria-disabled={isNpcPdfExportDisabled || undefined}>
      <FileDown aria-hidden="true" />
      <span className="truncate sm:hidden">{t("exportPdfShort")}</span>
      <span className="hidden truncate sm:inline">{t("exportPdf")}</span>
    </Button>
  );

  const exportPdfAction = isNpcPdfExportDisabled ? (
    <InfoTooltip
      content={t("pdfExport.npcComingSoon")}
      side="top"
      helpPlacement="corner"
      className={cn("max-w-full min-w-0", FOOTER_ACTION_FILL_INNER_CLASS)}
      moreInfoLabel={t("pdfExport.npcComingSoon")}>
      <DisabledTrigger
        label={t("pdfExport.npcComingSoonAria")}
        className={cn("max-w-full min-w-0", FOOTER_ACTION_FILL_INNER_CLASS)}>
        {exportPdfButton}
      </DisabledTrigger>
    </InfoTooltip>
  ) : (
    exportPdfButton
  );

  const linkedPlayerFooterLink =
    showLinkedPlayerFooter && npcLinkedPlayerId && !isEditing ? (
      <NpcLinkedPlayerFooterLink
        href={buildSessionCharacterHref(npcLinkedPlayerId, sessionCodeForMedia)}
        playerName={linkedPlayer ? formatCharacterName(linkedPlayer) || t("placeholder.noImage") : null}
      />
    ) : null;

  const exportPdfWithLinkedPlayer = (
    <div className={cn("inline-flex min-w-0 max-w-full flex-wrap items-center justify-end gap-2", FOOTER_ACTION_FILL_CLASS)}>
      {linkedPlayerFooterLink}
      {linkedPlayerFooterLink ? (
        <span
          className="hidden shrink-0 text-sm text-white/40 sm:inline"
          aria-hidden="true">
          |
        </span>
      ) : null}
      {exportPdfAction}
    </div>
  );

  const characterFooterActions = showEditControls ? (
    <div className="flex w-full min-w-0 flex-row-reverse gap-2 sm:w-auto">
      {/* Distinct keys: Edit and Save must never share a DOM node, otherwise the click
          on Edit lands on a button already switched to type="submit". @see FR-character-detail-view */}
      {isEditing ? (
        <React.Fragment key="edit-actions">
          <Button
            type="submit"
            form="character-update-form"
            disabled={isSaving || isAvatarCommitting || !hasPendingChanges}
            tabIndex={0}
            variant="primary"
            className={cn("max-w-full min-w-0", FOOTER_ACTION_FILL_CLASS)}
            aria-label={t("saveChanges")}
            aria-busy={isSaving || isAvatarCommitting}>
            <Save aria-hidden="true" />
            <span className="truncate">{isSaving || isAvatarCommitting ? t("saving") : t("saveChanges")}</span>
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={handleCancelEditor}
            disabled={isSaving || isAvatarCommitting}
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                handleCancelEditor();
              }
            }}
            className={cn("max-w-full min-w-0", FOOTER_ACTION_FILL_CLASS)}
            aria-label={t("cancel")}>
            <X aria-hidden="true" />
            <span className="truncate">{t("cancel")}</span>
          </Button>
        </React.Fragment>
      ) : (
        <React.Fragment key="view-actions">
          {isOwnPlayerSheet && hasLevelUpMenu(levelUp.status, characterLevel) ? (
            <LevelUpEditButton
              onEdit={() => setIsEditing(true)}
              status={levelUp.status}
              statusError={levelUp.error}
              characterLevel={characterLevel ?? 1}
              onPrepare={openLevelUpBuilder}
              onPreview={() => setLevelUpPreviewOpen(true)}
              onDeleteDraft={deleteLevelUpDraft}
              arrowRef={levelUpArrowRef}
              className={cn("max-w-full min-w-0", FOOTER_ACTION_FILL_CLASS)}
            />
          ) : (
          <Button
            type="button"
            onClick={() => setIsEditing(true)}
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setIsEditing(true);
              }
            }}
            variant="primary"
            align="start"
            className={cn("max-w-full min-w-0", FOOTER_ACTION_FILL_CLASS)}
            aria-label={t("editCharacter")}>
            <SquarePen aria-hidden="true" />
            <EditCharacterLabel />
          </Button>
          )}
          {exportPdfWithLinkedPlayer}
        </React.Fragment>
      )}
    </div>
  ) : linkedPlayerFooterLink ? (
    <div className="flex w-full min-w-0 justify-end">{exportPdfWithLinkedPlayer}</div>
  ) : null;

  const generalTabAvatar =
    isEditing && showEditControls ? (
      <MediaAvatarUpload
        scope="character"
        entityId={character._id}
        storedValue={editingAvatarStoredValue}
        sessionCode={sessionCodeForMedia}
        size="sheet"
        alt={avatarAlt}
        deferUpload
        previewUrl={avatarPreviewUrl}
        onPendingFile={handlePendingAvatarFile}
        onPendingRemove={handlePendingAvatarRemove}
        disabled={isSaving || isAvatarCommitting}
      />
    ) : (
      <MediaAvatar
        scope="character"
        entityId={character._id}
        storedValue={displayedAvatarStoredValue}
        sessionCode={sessionCodeForMedia}
        size="sheet"
        alt={avatarAlt}
        priority
      />
    );

  return (
    <main
      className="flex flex-col flex-1 min-h-0 overflow-hidden"
      id="characterView">
      <form
        id="character-update-form"
        className="flex flex-col flex-1 min-h-0"
        data-pull-to-refresh={isEditing ? "off" : undefined}
        onSubmit={(event) => {
          if (!isEditing) {
            event.preventDefault();
            return;
          }

          form.handleSubmit(handleCharacterSave, handleInvalid)(event);
        }}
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
                tabs={availableTabs}
                tabsWithErrors={isEditing ? tabsWithErrors : undefined}
              />
            </div>
          </div>

          {/* Contenu des onglets - scrollable (min-h-0 pour que les enfants h-full / flex-1 se calent sur la hauteur utile) */}
          <div
            id="characterScrollView"
            className="flex flex-1 min-h-0 flex-col overflow-y-auto overflow-x-hidden w-full mx-auto px-4 sm:px-6 md:px-8 py-4 pb-4 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-scrollbar-track [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-thumb]:bg-scrollbar-thumb [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:hover:bg-scrollbar-thumb-hover">
            <CharacterTabPanels
              character={character}
              form={form}
              isEditing={isEditing}
              onCharacterUpdate={onCharacterUpdate}
              showSessionGmCompanionsTab={showSessionGmCompanionsTab}
              liaisonActionsEnabled={!showSessionGmCompanionsTab}
              generalAvatar={generalTabAvatar}
            />
          </div>
        </Tabs>

        {isSessionLaunched ? (
          <CombatBanner
            characterId={character._id}
            footerActions={characterFooterActions}
          />
        ) : characterFooterActions ? (
          <div className="shrink-0 border-t border-layout-divider px-4 sm:px-6 md:px-8 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom,0px))]">
            <div className="flex w-full justify-end">{characterFooterActions}</div>
          </div>
        ) : null}
      </form>
      {isPlayer(character) ? (
        <LazyExportCharacterSheetPdfDialog
          character={character}
          open={isExportPdfDialogOpen}
          onOpenChange={setIsExportPdfDialogOpen}
          sessionCode={sessionCodeForMedia}
          playerName={playedByLabel ?? undefined}
        />
      ) : null}
      {isOwnPlayerSheet && isPlayer(character) && levelUp.status && levelUpReady ? (
        <LevelUpPreviewDialog
          open={levelUpPreviewOpen}
          onOpenChange={setLevelUpPreviewOpen}
          character={character}
          status={levelUp.status}
          returnFocusRef={levelUpArrowRef}
          onResume={openLevelUpBuilder}
          onApplied={(updated) => {
            toast.success(
              tLevelUp("applied", {
                name: formatCharacterName(updated),
                level: updated.progression?.level ?? nextLevelOf(characterLevel),
              }),
            );
            reloadLevelUp();
            if (onCharacterUpdate) onCharacterUpdate();
            else void refetchCharacter?.();
          }}
        />
      ) : null}
    </main>
  );
}
