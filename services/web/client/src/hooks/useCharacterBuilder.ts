"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { useAppDispatch } from "@/store/hooks";
import { setPlayerCodexDraft } from "@/store/slices/codexDraftSlice";
import rulesetService, { type RulesetDetail, type RulesetSummary } from "@/services/RulesetService";
import campaignService from "@/services/CampaignService";
import levelUpService, { resolveLevelUpRuleset, type LevelUpStatus } from "@/services/LevelUpService";
import CharacterService from "@/services/CharacterService";
import { answersFromSheet, type SheetImportIgnored } from "@/lib/characterBuilder/sheetImport";
import { planLevelUp } from "@/lib/characterBuilder/levelUpPreview";
import type { Player } from "@/types/character";
import { loadBuilderRulesets } from "@/lib/characterBuilder/builderRulesets";
import { evaluateBuilder } from "@/lib/rulesetEngine/engine";
import {
  RULESET_DEFAULT_LOCALE,
  RULESET_LOCALES,
  type BuilderAnswers,
  type BuilderEvaluation,
  type RulesetEntry,
  type RulesetLocale,
} from "@/lib/rulesetEngine/types";
import {
  adjacentPageKey,
  buildBreadcrumb,
  diffPageKeys,
  incompletePages,
  resolveCurrentPageKey,
} from "@/lib/characterBuilder/builderNavigation";
import { clearBuilderProgress, loadBuilderProgress, saveBuilderProgress } from "@/lib/characterBuilder/builderProgress";
import { preselectAnswers, readPreselect, withoutPreselect, type BuilderPreselect } from "@/lib/characterBuilder/preselect";
import { buildPlayerDraftFromSheet } from "@/lib/characterBuilder/builderDraft";
import { handOffBuilderPhoto } from "@/lib/characterBuilder/builderPhoto";
import { useBuilderPhotoState } from "@/hooks/useBuilderPhotoState";
import { takeBuilderReturnPath, withoutLocalePrefix } from "@/lib/characterBuilder/builderReturn";
import guestCharacterService, {
  guestErrorStatus,
  type UnsavedGuestCharacter,
} from "@/services/GuestCharacterService";
import {
  loadGuestBuilderToken,
  saveGuestBuilderToken,
  savePendingGuestSave,
} from "@/lib/guest/guestCharacterStorage";
import { BUILDER_SUMMARY_PAGE_KEY } from "@/lib/characterBuilder/builderProgress";

/**
 * State of the step-by-step character builder: ruleset loading, answers, engine evaluation, navigation,
 * session persistence and the hand-over to the Player creation form.
 *
 * In level-up mode it replays the stored answers of a character and prepares the next level as a draft.
 *
 * @see FR-ruleset-character-builder — Web builder UI
 * @see FR-character-level-up-draft — Builder in level-up mode
 */

export type CharacterBuilderStatus = "loading" | "error" | "empty" | "unavailable" | "choose" | "ready";

/**
 * Why the next level of a character cannot be prepared: maximum level, no published ruleset, a ruleset that cannot
 * rebuild a sheet, or a sheet value unknown to the rules (homebrew race or class).
 */
export type LevelUpBlockedReason =
  | NonNullable<LevelUpStatus["unavailableReason"]>
  | "no-ruleset"
  | "no-import"
  | "unmatched";

/** Outcome of « Valider le niveau » in the builder. */
export type LevelUpValidation = { ok: true; updated: Player } | { ok: false };

/** Level-up mode: the character whose next level is prepared. */
export type BuilderLevelUpTarget = { characterId: string };

type Loaded = { ruleset: RulesetDetail; entries: RulesetEntry[] };

export type UseCharacterBuilderOptions = {
  /** Session storage scope (one builder per route). */
  scope: string;
  /** Campaign whose ruleset the builder uses (FR-game-system — Ruleset reference); none in Player space. */
  campaignId?: string | null;
  /** Campaign group of the created character; empty groups in Player space. */
  groupId?: string | null;
  /** Player creation form opened at the end (`?fromBuilder=1`). */
  formPath: string;
  /** Destination of « Cancel » (the sheet in level-up mode). */
  cancelPath: string;
  /** Level-up mode (FR-character-level-up-draft); creation when absent. */
  levelUp?: BuilderLevelUpTarget;
  /** No account (FR-character-builder-guest): PDF download of a guest sheet in place of « Continue », no photo. */
  guest?: boolean;
  /** Destination of « Cancel » without an account (a full page load: outside the app). */
  guestCancelUrl?: string;
};

/** Guest sheet stored for the builder progress: its link token and the sheet normalized by the server. */
export type StoredGuestSheet = UnsavedGuestCharacter & { token: string };

const toRulesetLocale = (locale: string): RulesetLocale =>
  (RULESET_LOCALES as readonly string[]).includes(locale) ? (locale as RulesetLocale) : RULESET_DEFAULT_LOCALE;

const sessionStore = () => (typeof window === "undefined" ? undefined : window.sessionStorage);

export function useCharacterBuilder({
  scope,
  campaignId,
  groupId,
  formPath,
  cancelPath,
  levelUp,
  guest = false,
  guestCancelUrl,
}: UseCharacterBuilderOptions) {
  const levelUpCharacterId = levelUp?.characterId ?? null;
  const locale = toRulesetLocale(useLocale());
  const router = useRouter();
  const dispatch = useAppDispatch();

  const [status, setStatus] = useState<CharacterBuilderStatus>("loading");
  // Player space builder only: `?race=&class=&background=` from the public pages (FR-ruleset-character-builder —
  // Pre-selection by URL); read once, then applied to the first loaded ruleset or ignored.
  const preselect = useRef<BuilderPreselect | null | undefined>(undefined);
  if (preselect.current === undefined) {
    preselect.current =
      typeof window === "undefined" || levelUpCharacterId || campaignId ? null : readPreselect(window.location.search);
  }
  const settlePreselect = useCallback(() => {
    if (!preselect.current) return;
    preselect.current = null;
    window.history.replaceState(window.history.state, "", withoutPreselect(window.location.href));
  }, []);
  const [rulesets, setRulesets] = useState<RulesetSummary[]>([]);
  const [rulesetId, setRulesetId] = useState<string | null>(null);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [answers, setAnswers] = useState<BuilderAnswers>({});
  const [wantedPageKey, setWantedPageKey] = useState<string | null>(null);
  const [visited, setVisited] = useState<string[]>([]);
  const [reloadToken, setReloadToken] = useState(0);
  // Photo of the `avatar` field: a file kept in memory only (a reload drops it), handed to the creation form.
  const { photo, setPhotoFile } = useBuilderPhotoState();
  const restored = useRef(false);
  // Level-up mode: stored answers (replayed, hidden), the level they cover and why it cannot be prepared.
  const [levelUpStatus, setLevelUpStatus] = useState<LevelUpStatus | null>(null);
  const [blockedReason, setBlockedReason] = useState<LevelUpBlockedReason | null>(null);
  /** Sheet value that matches no catalog entry (`unmatched`). */
  const [blockedValue, setBlockedValue] = useState<string | null>(null);
  /** Answers of the levels already reached: stored, kept by the draft, or rebuilt from the sheet. */
  const [levelUpBase, setLevelUpBase] = useState<{
    answers: BuilderAnswers;
    fromSheet: boolean;
    /** Sheet values the rules do not know (homebrew race, background…), left out of the base. */
    ignored: SheetImportIgnored[];
  } | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  // Published rulesets (only the campaign one in a campaign); a saved progress or a single ruleset starts directly.
  useEffect(() => {
    if (levelUpCharacterId) return;
    let cancelled = false;
    setStatus("loading");
    loadBuilderRulesets(campaignId, {
      listRulesets: () => rulesetService.listRulesets(),
      getCampaign: (id) => campaignService.getCampaignById(id),
      resolveRuleset: (reference) => rulesetService.resolveRuleset(reference),
    })
      .then((list) => {
        if (cancelled) return;
        setRulesets(list);
        if (!list.length) return setStatus("empty");
        const saved = restored.current ? null : loadBuilderProgress(sessionStore(), scope);
        restored.current = true;
        if (saved && list.some((ruleset) => ruleset._id === saved.rulesetId)) {
          // An existing progress always wins over the pre-selection.
          settlePreselect();
          setAnswers(saved.answers);
          setWantedPageKey(saved.pageKey);
          setVisited(saved.visited);
          setRulesetId(saved.rulesetId);
        } else if (list.length === 1) {
          setRulesetId(list[0]._id);
        } else {
          setStatus("choose");
        }
      })
      .catch(() => !cancelled && setStatus("error"));
    return () => {
      cancelled = true;
    };
  }, [scope, campaignId, reloadToken, levelUpCharacterId, settlePreselect]);

  // Level-up mode: the character's stored answers and draft, on the published version of its ruleset.
  useEffect(() => {
    if (!levelUpCharacterId) return;
    let cancelled = false;
    setStatus("loading");
    (async () => {
      const levelUpState = await levelUpService.getStatus(levelUpCharacterId);
      if (cancelled) return;
      setLevelUpStatus(levelUpState);
      if (levelUpState.unavailableReason) {
        setBlockedReason(levelUpState.unavailableReason);
        return setStatus("unavailable");
      }
      const ruleset = await resolveLevelUpRuleset(levelUpState);
      if (cancelled) return;
      if (!ruleset) {
        setBlockedReason("no-ruleset");
        return setStatus("unavailable");
      }
      // FR-character-level-up-draft — Character without stored answers: the base is rebuilt from the sheet once, then
      // kept by the draft so preview and validation use the same one.
      const draftBase = levelUpState.draft && !levelUpState.draft.stale ? levelUpState.draft.baseAnswers : null;
      if (levelUpState.answersSource === "stored" && levelUpState.builderAnswers) {
        setLevelUpBase({ answers: levelUpState.builderAnswers, fromSheet: false, ignored: [] });
      } else {
        // Rebuilt even with a draft base: the notice lists the values the rules do not know.
        const [detail, entries, character] = await Promise.all([
          rulesetService.getRuleset(ruleset._id),
          rulesetService.getCatalog(ruleset._id),
          CharacterService.getCharacterById(levelUpCharacterId),
        ]);
        if (cancelled) return;
        const rebuilt = answersFromSheet({
          ruleset: detail,
          entries,
          sheet: character as unknown as Record<string, unknown>,
          locale,
          level: levelUpState.characterLevel,
        });
        if (draftBase) {
          setLevelUpBase({ answers: draftBase, fromSheet: true, ignored: rebuilt.ok ? rebuilt.ignored : [] });
        } else if (!rebuilt.ok) {
          setBlockedReason(rebuilt.reason);
          setBlockedValue(rebuilt.reason === "unmatched" ? rebuilt.value : null);
          return setStatus("unavailable");
        } else {
          setLevelUpBase({ answers: rebuilt.answers, fromSheet: true, ignored: rebuilt.ignored });
        }
      }
      setRulesets([ruleset]);
      const saved = restored.current ? null : loadBuilderProgress(sessionStore(), scope);
      restored.current = true;
      if (saved && saved.rulesetId === ruleset._id) {
        setAnswers(saved.answers);
        setWantedPageKey(saved.pageKey);
        setVisited(saved.visited);
      } else if (levelUpState.draft && !levelUpState.draft.stale) {
        setAnswers(levelUpState.draft.answers);
      }
      setRulesetId(ruleset._id);
    })().catch(() => !cancelled && setStatus("error"));
    return () => {
      cancelled = true;
    };
  }, [levelUpCharacterId, scope, reloadToken, locale]);

  // Ruleset and its whole catalog, loaded once per selected ruleset.
  useEffect(() => {
    if (!rulesetId) return;
    let cancelled = false;
    setStatus("loading");
    Promise.all([rulesetService.getRuleset(rulesetId), rulesetService.getCatalog(rulesetId)])
      .then(([ruleset, entries]) => {
        if (cancelled) return;
        setLoaded({ ruleset, entries });
        if (preselect.current) {
          const preselected = preselectAnswers(ruleset, entries, preselect.current);
          if (Object.keys(preselected).length) setAnswers((current) => ({ ...preselected, ...current }));
          settlePreselect();
        }
        setStatus("ready");
      })
      .catch(() => !cancelled && setStatus("error"));
    return () => {
      cancelled = true;
    };
  }, [rulesetId, reloadToken, settlePreselect]);

  const evaluation: BuilderEvaluation | null = useMemo(
    () =>
      loaded
        ? evaluateBuilder({
            ruleset: loaded.ruleset,
            entries: loaded.entries,
            answers,
            ...(levelUpStatus && levelUpBase
              ? {
                  savedAnswers: levelUpBase.answers,
                  context: {
                    mode: "levelUp" as const,
                    locale,
                    currentLevel: levelUpStatus.characterLevel,
                    targetLevel: levelUpStatus.characterLevel + 1,
                  },
                }
              : { context: { mode: "creation" as const, locale } }),
          })
        : null,
    [loaded, answers, locale, levelUpStatus, levelUpBase],
  );

  const pageKeys = useMemo(() => evaluation?.pages.map((page) => page.key) ?? [], [evaluation]);
  const previousPageKeys = useRef<string[]>([]);
  const currentKey = useMemo(
    () => (evaluation ? resolveCurrentPageKey(evaluation.pages, wantedPageKey, previousPageKeys.current) : null),
    [evaluation, wantedPageKey],
  );
  const pageChanges = useMemo(() => diffPageKeys(previousPageKeys.current, pageKeys), [pageKeys]);
  useEffect(() => {
    previousPageKeys.current = pageKeys;
  }, [pageKeys]);

  // Reopened from a guest sheet (« Modifier avec l'assistant », signed in): every page is visited, summary shown.
  // @see FR-character-builder-guest — Guest sheet page
  useEffect(() => {
    if (wantedPageKey !== BUILDER_SUMMARY_PAGE_KEY || !evaluation?.pages.length) return;
    setVisited(evaluation.pages.map((page) => page.key));
    setWantedPageKey(evaluation.pages[evaluation.pages.length - 1].key);
  }, [wantedPageKey, evaluation]);

  // The current page is visited; progress is saved on every change.
  useEffect(() => {
    if (currentKey && !visited.includes(currentKey)) setVisited((keys) => [...keys, currentKey]);
  }, [currentKey, visited]);
  useEffect(() => {
    if (status !== "ready" || !rulesetId) return;
    saveBuilderProgress(sessionStore(), scope, { rulesetId, answers, pageKey: currentKey, visited });
  }, [status, rulesetId, answers, currentKey, visited, scope]);

  const entryLabel = useMemo(() => {
    const labels = new Map<string, string>();
    for (const entry of loaded?.entries ?? []) {
      if (!labels.has(entry.key)) labels.set(entry.key, entry.label[locale] ?? entry.label.en);
    }
    return (key: string) => labels.get(key) ?? key;
  }, [loaded, locale]);

  const breadcrumb = useMemo(
    () => (evaluation && currentKey ? buildBreadcrumb(evaluation, currentKey, visited) : []),
    [evaluation, currentKey, visited],
  );
  const currentPage = evaluation?.pages.find((page) => page.key === currentKey) ?? null;
  const blockingPages = useMemo(() => (evaluation ? incompletePages(evaluation) : []), [evaluation]);

  const goTo = useCallback(
    (key: string) => {
      if (key === currentKey || visited.includes(key)) setWantedPageKey(key);
    },
    [currentKey, visited],
  );
  const goToAdjacent = useCallback(
    (direction: "previous" | "next") => {
      if (!evaluation || !currentKey) return;
      // A page with an error cannot be left forward (FR-ruleset-character-builder — Pages and breadcrumb).
      if (direction === "next" && evaluation.pages.find((page) => page.key === currentKey)?.complete === false) return;
      const key = adjacentPageKey(evaluation.pages, currentKey, direction);
      if (key) setWantedPageKey(key);
    },
    [evaluation, currentKey],
  );

  /** Level-up mode: stores the draft (with the base rebuilt from the sheet, if any). */
  const storeLevelUpDraft = useCallback(async () => {
    if (!levelUpCharacterId || !levelUpStatus || !levelUpBase) throw new Error("level-up not ready");
    await levelUpService.saveDraft(
      levelUpCharacterId,
      levelUpStatus.characterLevel,
      answers,
      levelUpBase.fromSheet ? levelUpBase.answers : null,
    );
  }, [levelUpCharacterId, levelUpStatus, levelUpBase, answers]);

  /** « Enregistrer le brouillon »: stores the draft, then back to the sheet. */
  const saveLevelUpDraft = useCallback(async () => {
    if (!evaluation || blockingPages.length || saving) return;
    setSaving(true);
    setSaveFailed(false);
    try {
      await storeLevelUpDraft();
      clearBuilderProgress(sessionStore(), scope);
      router.replace(cancelPath);
    } catch {
      setSaveFailed(true);
      setSaving(false);
    }
  }, [evaluation, blockingPages, saving, storeLevelUpDraft, scope, router, cancelPath]);

  /**
   * « Valider le niveau » after the simple confirmation (the summary was the recap): stores the draft and applies it
   * at once, then back to the sheet. On failure the builder stays open, the draft being saved.
   */
  const validateLevelUp = useCallback(async (): Promise<LevelUpValidation> => {
    if (!levelUpCharacterId || !levelUpStatus || !levelUpBase || !loaded || !evaluation || blockingPages.length || saving)
      return { ok: false };
    setSaving(true);
    setSaveFailed(false);
    try {
      await storeLevelUpDraft();
      const character = (await CharacterService.getCharacterById(levelUpCharacterId)) as Player;
      const plan = planLevelUp({
        ruleset: loaded.ruleset,
        entries: loaded.entries,
        locale,
        savedAnswers: levelUpBase.answers,
        draftAnswers: answers,
        baseLevel: levelUpStatus.characterLevel,
        character,
      });
      if (!plan.ok) throw new Error("incomplete");
      const updated = await levelUpService.apply(levelUpCharacterId, {
        baseLevel: levelUpStatus.characterLevel,
        builderAnswers: plan.builderAnswers,
        sheet: plan.gains.sheet,
      });
      clearBuilderProgress(sessionStore(), scope);
      router.replace(cancelPath);
      return { ok: true, updated };
    } catch {
      setSaveFailed(true);
      setSaving(false);
      return { ok: false };
    }
  }, [
    levelUpCharacterId,
    levelUpStatus,
    levelUpBase,
    loaded,
    evaluation,
    blockingPages,
    saving,
    storeLevelUpDraft,
    locale,
    answers,
    scope,
    router,
    cancelPath,
  ]);

  /**
   * Without an account: stores the projected sheet as a guest sheet (created once, then updated, so every PDF of the
   * progress has the same QR code). A guest sheet already saved to an account or gone gives way to a new one.
   * @see FR-character-builder-guest — End of the builder without an account
   */
  const storeGuestSheet = useCallback(async (humanToken: string | null = null): Promise<StoredGuestSheet> => {
    if (!evaluation || blockingPages.length) throw new Error("builder incomplete");
    const draft = buildPlayerDraftFromSheet(evaluation.sheet, null, rulesetId, answers);
    const storage = sessionStore();
    const token = loadGuestBuilderToken(storage);
    if (token) {
      try {
        return { ...(await guestCharacterService.update(token, draft)), token };
      } catch (error) {
        const status = guestErrorStatus(error);
        if (status !== 404 && status !== 409) throw error;
      }
    }
    const created = await guestCharacterService.create(draft, humanToken);
    saveGuestBuilderToken(storage, created.token);
    return created;
  }, [evaluation, blockingPages, rulesetId, answers]);

  const finish = useCallback(() => {
    if (!evaluation || blockingPages.length) return;
    // A guest sheet downloaded before signing in is saved to the account by the form: its QR code then leads to the
    // character (FR-character-builder-guest — Saving a guest sheet to an account).
    const storage = sessionStore();
    savePendingGuestSave(storage, groupId ? null : loadGuestBuilderToken(storage));
    saveGuestBuilderToken(storage, null);
    dispatch(setPlayerCodexDraft(buildPlayerDraftFromSheet(evaluation.sheet, groupId, rulesetId, answers)));
    handOffBuilderPhoto(photo?.file ?? null);
    clearBuilderProgress(sessionStore(), scope);
    // Replace the builder in the history: cancelling the form goes back to the page shown before the builder.
    router.replace(formPath);
  }, [evaluation, blockingPages, dispatch, groupId, rulesetId, answers, photo, scope, router, formPath]);

  const cancel = useCallback(() => {
    clearBuilderProgress(sessionStore(), scope);
    // Leaving the builder leaves its guest sheet unchanged (a builder reopened from a guest sheet included).
    saveGuestBuilderToken(sessionStore(), null);
    if (guest) {
      // The other app pages need an account: leave for the public site (FR-character-builder-guest).
      takeBuilderReturnPath(sessionStore());
      if (guestCancelUrl) window.location.assign(guestCancelUrl);
      return;
    }
    const returnPath = takeBuilderReturnPath(sessionStore());
    // The saved page holds the locale (`window.location`); this router adds it itself.
    router.replace(returnPath ? withoutLocalePrefix(returnPath) : cancelPath);
  }, [scope, router, cancelPath, guest, guestCancelUrl]);

  const chooseRuleset = useCallback((id: string) => {
    setAnswers({});
    setPhotoFile(null);
    setVisited([]);
    setWantedPageKey(null);
    setRulesetId(id);
  }, [setPhotoFile]);

  const retry = useCallback(() => setReloadToken((token) => token + 1), []);

  return {
    status,
    locale,
    isLevelUp: Boolean(levelUpCharacterId),
    /** Level reached by the level-up (level-up mode only). */
    targetLevel: levelUpStatus ? levelUpStatus.characterLevel + 1 : null,
    blockedReason,
    blockedValue,
    /** Level-up from a base rebuilt from the sheet: some values of the new level may be uncertain. */
    levelUpFromSheet: Boolean(levelUpBase?.fromSheet),
    levelUpIgnored: levelUpBase?.ignored ?? [],
    saveLevelUpDraft,
    validateLevelUp,
    saving,
    saveFailed,
    rulesets,
    ruleset: loaded?.ruleset ?? null,
    evaluation,
    answers,
    setAnswers,
    currentPage,
    breadcrumb,
    blockingPages,
    pageChanges,
    entryLabel,
    goTo,
    goToAdjacent,
    finish,
    cancel,
    isGuest: guest && !levelUpCharacterId,
    storeGuestSheet,
    photo,
    setPhotoFile,
    chooseRuleset,
    retry,
  };
}
