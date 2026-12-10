"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useForm, type FieldValues } from "react-hook-form";
import { AlertCircle, FileDown, Loader2, LogIn, RefreshCw, Save, ScrollText } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Tabs } from "@/components/ui/tabs";
import CharacterTabs from "@/components/character/CharacterTabs";
import CharacterTabPanels from "@/components/character/CharacterTabPanels";
import { CHARACTER_TABS, type CharacterTab } from "@/components/character/characterTabsConfig";
import { MediaAvatar } from "@/components/media/MediaAvatar";
import { LazyExportCharacterSheetPdfDialog } from "@/components/lazy/lazyDialogs";
import { SCROLLBAR_CLASS } from "@/components/ui/scrollbar";
import { useRouter } from "@/i18n/navigation";
import { useKeycloak } from "@/providers/KeycloakProvider";
import { useAppDispatch } from "@/store/hooks";
import { setPlayerCodexDraft } from "@/store/slices/codexDraftSlice";
import guestCharacterService, {
  guestErrorStatus,
  guestSheetAsPlayer,
  type GuestCharacterView as GuestView,
  type UnsavedGuestCharacter,
} from "@/services/GuestCharacterService";
import { buildPlayerDraftFromSheet } from "@/lib/characterBuilder/builderDraft";
import { BUILDER_SUMMARY_PAGE_KEY, saveBuilderProgress } from "@/lib/characterBuilder/builderProgress";
import { saveBuilderReturnPath } from "@/lib/characterBuilder/builderReturn";
import { buildCharacterBuilderRoutes } from "@/lib/characterBuilder/builderRoutes";
import { replaceCharacterTabInUrl } from "@/lib/characterTabUrl";
import { characterDisplayName } from "@/lib/duplicateName";
import {
  saveGuestBuilderToken,
  savePendingGuestEdit,
  savePendingGuestSave,
  takeGuestReturnAction,
} from "@/lib/guest/guestCharacterStorage";
import { buildGuestCharacterPageUrl, GUEST_BUILDER_PATH } from "@/lib/guest/guestRoutes";
import { publicHomePath } from "@/constants/publicSite";
import { trackFunnel } from "@/lib/analytics/funnel";
import { cn } from "@/lib/utils";

type LoadState =
  | { kind: "loading" }
  | { kind: "error" }
  | { kind: "missing"; reason: "notFound" | "deleted" }
  | { kind: "unsaved"; guest: UnsavedGuestCharacter };

const PLAYER_FORM_PATH = "/characters/new/players?fromBuilder=1";

/**
 * Page opened by the QR code of a guest sheet PDF: the sheet read-only while unsaved (download again, change it with
 * the builder, save it to an account), a redirect to the character once saved.
 * @see FR-character-builder-guest — Guest sheet page, Saving a guest sheet to an account
 */
export default function GuestCharacterView({ token }: { token: string }) {
  const t = useTranslations("guestCharacter");
  const locale = useLocale();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { authenticated, loginHere } = useKeycloak();
  const [state, setState] = useState<LoadState>({ kind: "loading" });
  const [reload, setReload] = useState(0);
  const [pdfOpen, setPdfOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setState({ kind: "loading" });
    guestCharacterService
      .get(token)
      .then((view: GuestView) => {
        if (cancelled) return;
        if (view.status === "saved") {
          router.replace(`/characters/${encodeURIComponent(view.characterId)}`);
          return;
        }
        if (view.status === "deleted") return setState({ kind: "missing", reason: "deleted" });
        setState({ kind: "unsaved", guest: view });
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setState(guestErrorStatus(error) === 404 ? { kind: "missing", reason: "notFound" } : { kind: "error" });
      });
    return () => {
      cancelled = true;
    };
  }, [token, reload, router]);

  const guest = state.kind === "unsaved" ? state.guest : null;
  const player = useMemo(() => (guest ? guestSheetAsPlayer(guest.sheet) : null), [guest]);

  /** Opens the creation form pre-filled with the guest sheet; saving it creates the character through the link. */
  const openSaveForm = useCallback(() => {
    if (!guest) return;
    savePendingGuestSave(window.sessionStorage, token);
    saveBuilderReturnPath(window.sessionStorage, window.location.pathname);
    dispatch(
      setPlayerCodexDraft(
        buildPlayerDraftFromSheet(
          guest.sheet as unknown as Record<string, unknown>,
          null,
          guest.rulesetId,
          guest.builderAnswers,
        ),
      ),
    );
    router.push(PLAYER_FORM_PATH);
  }, [guest, token, dispatch, router]);

  /**
   * Signed-in only: the builder reopens on the summary with the stored answers; its « Continue » then saves this guest
   * sheet to the account (the builder hands its token to the creation form).
   */
  const openBuilder = useCallback(() => {
    if (!guest?.rulesetId) return;
    const { scope } = buildCharacterBuilderRoutes();
    saveBuilderProgress(window.sessionStorage, scope, {
      rulesetId: guest.rulesetId,
      answers: guest.builderAnswers ?? {},
      pageKey: BUILDER_SUMMARY_PAGE_KEY,
      visited: [],
    });
    saveGuestBuilderToken(window.sessionStorage, token);
    saveBuilderReturnPath(window.sessionStorage, window.location.pathname);
    router.push(GUEST_BUILDER_PATH);
  }, [guest, token, router]);

  // Back from the sign-in asked on this page: the save form or the builder opens at once.
  useEffect(() => {
    if (!authenticated || !guest) return;
    const action = takeGuestReturnAction(window.sessionStorage, token);
    if (action === "edit") openBuilder();
    else if (action === "save") openSaveForm();
  }, [authenticated, guest, token, openSaveForm, openBuilder]);

  const signInToSave = () => {
    savePendingGuestSave(window.sessionStorage, token);
    trackFunnel("guest_sign_in_clicked", { location: "guest-sheet-save" });
    loginHere();
  };

  /** Changing a guest sheet needs an account (FR-character-builder-guest, decision 2026-12-09). */
  const editWithBuilder = () => {
    if (authenticated) return openBuilder();
    savePendingGuestEdit(window.sessionStorage, token);
    trackFunnel("guest_sign_in_clicked", { location: "guest-sheet-edit" });
    loginHere();
  };

  const form = useForm<FieldValues>({ values: (player ?? {}) as FieldValues });
  const [activeTab, setActiveTab] = useState<CharacterTab>("general");

  if (state.kind === "loading") {
    return (
      <main
        aria-busy="true"
        className="flex flex-1 items-start px-4 py-4 sm:px-6 md:px-8">
        <p
          role="status"
          className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2
            className="size-4 animate-spin"
            aria-hidden="true"
          />
          {t("loading")}
        </p>
      </main>
    );
  }

  if (state.kind === "error") {
    return (
      <main className="flex flex-1 flex-col items-start gap-3 px-4 py-4 sm:px-6 md:px-8">
        <p
          role="alert"
          className="text-sm text-destructive">
          {t("loadError")}
        </p>
        <Button
          type="button"
          variant="secondary"
          onClick={() => setReload((value) => value + 1)}>
          <RefreshCw aria-hidden="true" />
          {t("retry")}
        </Button>
      </main>
    );
  }

  if (state.kind === "missing") {
    return (
      <main className="flex flex-1 flex-col items-start gap-3 px-4 py-4 sm:px-6 md:px-8">
        <h1 className="text-2xl font-semibold text-white">{t(`${state.reason}.title`)}</h1>
        <p className="text-sm text-muted-foreground">{t(`${state.reason}.description`)}</p>
        {authenticated ? (
          <Button
            variant="secondary"
            onClick={() => router.push("/welcome")}>
            {t("backHome")}
          </Button>
        ) : (
          <Button
            asChild
            variant="secondary">
            <a href={publicHomePath(locale)}>{t("backHome")}</a>
          </Button>
        )}
      </main>
    );
  }

  const unsavedPlayer = player!;
  const name = characterDisplayName(unsavedPlayer);

  return (
    <main
      id="guestCharacterView"
      className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="flex shrink-0 flex-col gap-1 px-4 pb-2 sm:px-6 md:px-8">
        <h1 className="flex items-center gap-2 text-2xl font-semibold text-white sm:text-3xl">
          <ScrollText
            className="size-6 shrink-0 text-primary-light"
            aria-hidden="true"
          />
          {name || t("untitled")}
        </h1>
        <p className="flex items-start gap-2 text-sm text-muted-foreground">
          <AlertCircle
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <span id={authenticated ? undefined : "guest-edit-needs-account"}>
            {authenticated ? t("notSavedSignedIn") : t("notSaved")}
          </span>
        </p>
      </div>
      <Tabs
        value={activeTab}
        onValueChange={(tab) => {
          setActiveTab(tab as CharacterTab);
          replaceCharacterTabInUrl(tab);
        }}
        className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="shrink-0 px-2 pb-2 sm:px-6 md:px-8">
          <CharacterTabs
            activeTab={activeTab}
            tabs={CHARACTER_TABS}
          />
        </div>
        <div
          className={cn(
            "flex min-h-0 w-full flex-1 flex-col overflow-y-auto overflow-x-hidden px-4 py-4 sm:px-6 md:px-8",
            SCROLLBAR_CLASS,
          )}>
          {/* Read-only: no `onCharacterUpdate`, so no in-place change (HP, spells, coins) is offered. */}
          <CharacterTabPanels
            character={unsavedPlayer}
            form={form}
            isEditing={false}
            tabs={CHARACTER_TABS}
            generalAvatar={
              <MediaAvatar
                scope="character"
                entityId="guest"
                size="sheet"
                enabled={false}
                alt={t("noPhoto")}
              />
            }
          />
        </div>
      </Tabs>
      <footer className="shrink-0 border-t border-layout-divider px-4 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom,0px))] sm:px-6 md:px-8">
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button
            type="button"
            variant="secondary"
            disabled={!guest?.rulesetId}
            aria-describedby={authenticated ? undefined : "guest-edit-needs-account"}
            onClick={editWithBuilder}>
            {authenticated ? <ScrollText aria-hidden="true" /> : <LogIn aria-hidden="true" />}
            {t("editWithBuilder")}
          </Button>
          <Button
            type="button"
            variant="secondary"
            aria-haspopup="dialog"
            onClick={() => setPdfOpen(true)}>
            <FileDown aria-hidden="true" />
            {t("download")}
          </Button>
          {authenticated ? (
            <Button
              type="button"
              variant="primary"
              onClick={openSaveForm}>
              <Save aria-hidden="true" />
              {t("saveToAccount")}
            </Button>
          ) : (
            <Button
              type="button"
              variant="primary"
              onClick={signInToSave}>
              <LogIn aria-hidden="true" />
              {t("signIn")}
            </Button>
          )}
        </div>
      </footer>
      <LazyExportCharacterSheetPdfDialog
        open={pdfOpen}
        onOpenChange={setPdfOpen}
        character={unsavedPlayer}
        prepareExport={async () => ({
          character: unsavedPlayer,
          target: { pageUrl: buildGuestCharacterPageUrl(window.location.origin, locale, token) },
        })}
      />
    </main>
  );
}
