"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  FilePen,
  Check,
  ArrowLeft,
  ArrowRight,
  CloudUpload,
  FileDown,
  Loader2,
  RefreshCw,
  Save,
  ScrollText,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useToast } from "@/hooks/useToast";
import { characterDisplayName as formatCharacterName } from "@/lib/duplicateName";
import { SCROLLBAR_CLASS } from "@/components/ui/scrollbar";
import { cn } from "@/lib/utils";
import { Link } from "@/i18n/navigation";
import { BuilderBreadcrumb } from "@/components/characterBuilder/BuilderBreadcrumb";
import { BuilderPageFields } from "@/components/characterBuilder/BuilderPageFields";
import { BuilderPhotoContext } from "@/components/characterBuilder/BuilderPhotoContext";
import { LevelUpUncertainNote } from "@/components/character/levelUp/LevelUpUncertainNote";
import { BuilderCancelButton, COMPACT_BUTTON_CLASS } from "@/components/characterBuilder/BuilderCancelButton";
import { useCharacterBuilder, type UseCharacterBuilderOptions } from "@/hooks/useCharacterBuilder";
import { adjacentPageKey, droppedAnswerIssues, pageErrorFields } from "@/lib/characterBuilder/builderNavigation";
import { useKeycloak } from "@/providers/KeycloakProvider";
import { LazyExportCharacterSheetPdfDialog } from "@/components/lazy/lazyDialogs";
import { buildPlayerDraftFromSheet } from "@/lib/characterBuilder/builderDraft";
import { buildGuestCharacterPageUrl, guestCharacterPath } from "@/lib/guest/guestRoutes";
import { guestSheetAsPlayer, type GuestCharacterSheet } from "@/services/GuestCharacterService";
import { publicHomePath } from "@/constants/publicSite";
import { trackFunnel } from "@/lib/analytics/funnel";

/** Scroll area of the builder: page padding and scrollbar tokens of the character sheet (docs/design.md §3.2). */
const BUILDER_SCROLL_CLASS = cn(
  "flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden px-4 py-4 sm:px-6 md:px-8",
  SCROLLBAR_CLASS,
);

/**
 * Column of the builder content and actions: full width up to the page cap of the wide business pages (initiative
 * tracker, `max-w-[1520px]`, docs/design.md §6.2), then centered in `main`, content left-aligned (§5.3.10). The scroll
 * area and the footer line keep the full width.
 */
const BUILDER_COLUMN_CLASS = "mx-auto flex w-full min-w-0 max-w-[1520px] flex-col gap-4";

/** Action bar of the builder: same bar as the sheet edit footer (structural line, page padding). */
const BUILDER_FOOTER_CLASS =
  "shrink-0 border-t border-frame px-4 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom,0px))] sm:px-6 md:px-8";

/**
 * Step-by-step character builder: loading/error/empty states, ruleset choice, breadcrumb, current page, navigation
 * and the hand-over to the Player creation form; in level-up mode, the next level saved as a draft.
 * @see FR-ruleset-character-builder — Web builder UI
 * @see FR-character-level-up-draft — Builder in level-up mode
 */
export default function CharacterBuilderView(options: UseCharacterBuilderOptions & { manualFormPath: string }) {
  const t = useTranslations("characterBuilder");
  const tLevelUp = useTranslations("characterBuilder.levelUp");
  const tGuest = useTranslations("characterBuilder.guest");
  const toast = useToast();
  const locale = useLocale();
  const { authenticated, loginHere } = useKeycloak();
  // Without an account only the Player space builder is reachable (FR-character-builder-guest).
  const guest = !authenticated && !options.levelUp && !options.campaignId;
  const builder = useCharacterBuilder({ ...options, guest, guestCancelUrl: publicHomePath(locale) });
  const [guestPdfOpen, setGuestPdfOpen] = useState(false);
  // Guest sheet stored by the last download, announced on the summary (FR-character-builder-guest).
  const preparedGuestToken = useRef<string | null>(null);
  const [onlineGuestToken, setOnlineGuestToken] = useState<string | null>(null);
  const { status, evaluation, currentPage, breadcrumb, blockingPages, pageChanges } = builder;
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [announcement, setAnnouncement] = useState("");
  const droppedCount = evaluation ? droppedAnswerIssues(evaluation).length : 0;

  // Focus the page title when the page changes (not on the first render).
  const lastPageKey = useRef<string | null>(null);
  useEffect(() => {
    if (!currentPage) return;
    if (lastPageKey.current && lastPageKey.current !== currentPage.key) headingRef.current?.focus();
    lastPageKey.current = currentPage.key;
  }, [currentPage]);

  // Builder funnel (FR-public-site — Analytics): started once, summary reached once per visit; level-up excluded.
  const trackedStart = useRef(false);
  const trackedSummary = useRef(false);
  const onSummary = Boolean(
    evaluation && currentPage && adjacentPageKey(evaluation.pages, currentPage.key, "next") === null,
  );
  useEffect(() => {
    if (builder.isLevelUp || !currentPage) return;
    if (!trackedStart.current) {
      trackedStart.current = true;
      trackFunnel("builder_started", { guest: builder.isGuest });
    }
    if (onSummary && !trackedSummary.current) {
      trackedSummary.current = true;
      trackFunnel("builder_summary_reached", { guest: builder.isGuest });
    }
  }, [builder.isLevelUp, builder.isGuest, currentPage, onSummary]);

  // Announce pages added or removed and answers dropped by the last change.
  useEffect(() => {
    const parts = [
      pageChanges.added.length && lastPageKey.current ? t("pagesAdded", { count: pageChanges.added.length }) : "",
      pageChanges.removed.length ? t("pagesRemoved", { count: pageChanges.removed.length }) : "",
    ].filter(Boolean);
    if (parts.length) setAnnouncement(parts.join(". "));
  }, [pageChanges, t]);
  useEffect(() => {
    if (droppedCount) setAnnouncement(t("answerDropped"));
  }, [droppedCount, t]);

  // Same frame as the character sheet (docs/design.md §5.3.10): the content scrolls with the project scrollbar, the
  // actions stay in a footer bar split by the structural line.
  const shell = (children: React.ReactNode, busy = false, footer?: React.ReactNode) => (
    <main
      id="characterBuilderView"
      className="flex min-h-0 flex-1 flex-col overflow-hidden"
      data-pull-to-refresh="off"
      aria-busy={busy || undefined}>
      <div className={BUILDER_SCROLL_CLASS}>
        <div className={BUILDER_COLUMN_CLASS}>
          <header className="flex min-w-0 flex-col gap-1">
            <h1 className="flex items-center gap-2 text-2xl font-semibold text-white sm:text-3xl">
              <ScrollText
                className="size-6 shrink-0 text-primary-light"
                aria-hidden="true"
              />
              {builder.isLevelUp && builder.targetLevel
                ? tLevelUp("title", { level: builder.targetLevel })
                : t("title")}
            </h1>
            {builder.ruleset ? (
              <p className="text-sm text-muted-foreground">
                {t("rulesetName", {
                  name: builder.ruleset.name[builder.locale] ?? builder.ruleset.name.en,
                })}
              </p>
            ) : null}
          </header>
          <p
            role="status"
            aria-live="polite"
            className="sr-only">
            {announcement}
          </p>
          {children}
        </div>
      </div>
      {footer ? (
        <footer className={BUILDER_FOOTER_CLASS}>
          <div className={BUILDER_COLUMN_CLASS}>{footer}</div>
        </footer>
      ) : null}
    </main>
  );

  if (status === "unavailable") {
    return shell(
      <section
        role="alert"
        className="flex flex-col items-start gap-3">
        <p className="text-sm text-white">
          {tLevelUp(`unavailable.${builder.blockedReason ?? "no-ruleset"}`, { value: builder.blockedValue ?? "" })}
        </p>
        <Button
          asChild
          variant="secondary">
          <Link href={options.cancelPath}>{tLevelUp("backToSheet")}</Link>
        </Button>
      </section>,
    );
  }

  if (status === "loading") {
    return shell(
      <p
        role="status"
        className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2
          className="size-4 animate-spin"
          aria-hidden="true"
        />
        {t("loading")}
      </p>,
      true,
    );
  }

  if (status === "error") {
    return shell(
      <div
        role="alert"
        className="flex flex-col items-start gap-3">
        <p className="text-sm text-destructive">{t("loadError")}</p>
        <Button
          type="button"
          variant="secondary"
          onClick={builder.retry}>
          <RefreshCw aria-hidden="true" />
          {t("retry")}
        </Button>
      </div>,
    );
  }

  if (status === "empty") {
    return shell(
      <div className="flex flex-col items-start gap-3">
        <p className="text-sm text-white">{t("empty")}</p>
        <p className="text-sm text-muted-foreground">{t("emptyHint")}</p>
        <Button
          asChild
          variant="secondary">
          <Link href={options.manualFormPath}>{t("openForm")}</Link>
        </Button>
      </div>,
    );
  }

  if (status === "choose") {
    return shell(
      <section
        aria-labelledby="builder-choose-ruleset"
        className="flex flex-col gap-3">
        <h2
          id="builder-choose-ruleset"
          className="text-lg font-semibold text-white">
          {t("chooseRuleset")}
        </h2>
        <p className="text-sm text-muted-foreground">{t("chooseRulesetDescription")}</p>
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {builder.rulesets.map((ruleset) => (
            <li key={ruleset._id}>
              <Button
                type="button"
                variant="secondary"
                className="h-auto w-full flex-col items-start gap-1 whitespace-normal py-3 text-left"
                onClick={() => builder.chooseRuleset(ruleset._id)}>
                <span className="font-semibold">{ruleset.name[builder.locale] ?? ruleset.name.en}</span>
                {ruleset.description ? (
                  <span className="text-xs text-muted-foreground">
                    {ruleset.description[builder.locale] ?? ruleset.description.en}
                  </span>
                ) : null}
              </Button>
            </li>
          ))}
        </ul>
      </section>,
    );
  }

  if (!evaluation || !currentPage) return shell(null, true);

  const hasNext = adjacentPageKey(evaluation.pages, currentPage.key, "next") !== null;
  const hasPrevious = adjacentPageKey(evaluation.pages, currentPage.key, "previous") !== null;
  const blockingId = "builder-blocking-pages";
  // « Next » stays disabled while the page has an error (shown on its fields); count warnings never block.
  const nextBlocked = pageErrorFields(evaluation, currentPage).length > 0;
  const levelUpSummary = builder.isLevelUp && !hasNext;
  // Creation summary on a phone: two lines, navigation then final actions (FR-ruleset-character-builder).
  const creationSummary = !builder.isLevelUp && !hasNext;

  return shell(
    <>
      <BuilderBreadcrumb
        steps={breadcrumb}
        onSelect={builder.goTo}
      />
      {/* Not a region: its cards are the regions (a page region would duplicate the name of its main card). */}
      <div className="flex min-w-0 flex-col gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <h2
            id="builder-page-title"
            ref={headingRef}
            tabIndex={-1}
            className="rounded-[10px] text-xl font-semibold text-white outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:text-2xl">
            {currentPage.title}
          </h2>
          {currentPage.description ? <p className="text-sm text-muted-foreground">{currentPage.description}</p> : null}
        </div>
        {builder.isLevelUp && builder.levelUpFromSheet ? (
          <LevelUpUncertainNote ignored={builder.levelUpIgnored} />
        ) : null}
        <BuilderPhotoContext.Provider
          value={{ photo: builder.photo, setPhotoFile: builder.setPhotoFile, disabled: builder.isGuest }}>
          <BuilderPageFields
            page={currentPage}
            evaluation={evaluation}
            answers={builder.answers}
            onAnswersChange={builder.setAnswers}
            entryLabel={builder.entryLabel}
            onGoToPage={builder.goTo}
          />
        </BuilderPhotoContext.Provider>
      </div>

      {!hasNext && blockingPages.length ? (
        <section
          id={blockingId}
          aria-labelledby={`${blockingId}-title`}
          className="flex flex-col gap-1">
          {/* A plain error line, no tinted box (docs/design.md §5.3); the icon keeps the meaning without color. */}
          <h2
            id={`${blockingId}-title`}
            className="flex items-center gap-2 text-sm font-semibold text-destructive">
            <AlertCircle
              className="size-4 shrink-0"
              aria-hidden="true"
            />
            {t("blockingTitle")}
          </h2>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 pl-6">
            {blockingPages.map((page) => (
              <li key={page.key}>
                <Button
                  type="button"
                  variant="link"
                  className="h-auto px-0 text-primary-light"
                  onClick={() => builder.goTo(page.key)}>
                  {page.breadcrumb}
                </Button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {builder.isGuest && !hasNext ? (
        <LazyExportCharacterSheetPdfDialog
          open={guestPdfOpen}
          onOpenChange={setGuestPdfOpen}
          character={guestSheetAsPlayer(
            buildPlayerDraftFromSheet(evaluation.sheet, null, null, null) as GuestCharacterSheet,
          )}
          notice={tGuest("savedOnlineNotice")}
          onExported={() => {
            setOnlineGuestToken(preparedGuestToken.current);
            trackFunnel("guest_pdf_downloaded");
          }}
          prepareExport={async (humanToken) => {
            const stored = await builder.storeGuestSheet(humanToken);
            preparedGuestToken.current = stored.token;
            return {
              character: guestSheetAsPlayer(stored.sheet),
              target: { pageUrl: buildGuestCharacterPageUrl(window.location.origin, locale, stored.token) },
            };
          }}
        />
      ) : null}
      {builder.saveFailed ? (
        <p
          role="alert"
          className="flex items-center gap-2 text-sm text-destructive">
          <AlertCircle
            className="size-4 shrink-0"
            aria-hidden="true"
          />
          {tLevelUp("saveError")}
        </p>
      ) : null}
    </>,
    builder.saving,
    // One line on every width: each button shares the phone width (`flex-1 basis-0`), natural widths from `sm`.
    // Level-up summary (4 actions): still one line on a phone, « Annuler », « Précédent » and « Enregistrer le
    // brouillon » become icon-only (labels kept as accessible names), « Valider le niveau » takes the rest
    // (FR-character-level-up-draft — Builder in level-up mode).
    // Creation summary on a phone: the row wraps and its buttons are direct items (`contents` group): line 1
    // « Annuler » left, « Précédent » (and guest « PDF ») right, line 2 the final action alone over the full width,
    // icons kept (FR-ruleset-character-builder, FR-character-builder-guest).
    <>
      {builder.isGuest && !hasNext && onlineGuestToken ? (
        <p
          role="status"
          className="mb-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-white/80">
          <CloudUpload
            className="size-4 shrink-0 text-primary-light"
            aria-hidden="true"
          />
          <span>{tGuest("savedOnline")}</span>
          <Link
            href={guestCharacterPath(onlineGuestToken)}
            className="font-semibold text-primary-light underline underline-offset-2 hover:text-white focus-visible:ring-2 focus-visible:ring-primary rounded-sm">
            {tGuest("viewOnline")}
          </Link>
        </p>
      ) : null}
      <div className={cn("flex items-center gap-2 sm:justify-between", creationSummary && "max-sm:flex-wrap")}>
        <BuilderCancelButton
          answers={builder.answers}
          onCancel={builder.cancel}
          mode={builder.isLevelUp ? "levelUp" : "creation"}
          compact={levelUpSummary}
          className={cn(
            "min-w-0 flex-1 basis-0 sm:flex-none sm:basis-auto",
            creationSummary && "max-sm:mr-auto max-sm:flex-none max-sm:basis-auto",
          )}
        />
        <div
          className={cn(
            "flex min-w-0 basis-0 gap-2 sm:flex-none sm:basis-auto",
            levelUpSummary ? "flex-1" : "flex-[2]",
            creationSummary && "max-sm:contents",
          )}>
          <Button
            type="button"
            variant="secondary"
            className={cn(
              "min-w-0 flex-1 sm:flex-none",
              levelUpSummary && COMPACT_BUTTON_CLASS,
              creationSummary && "max-sm:flex-none",
            )}
            disabled={!hasPrevious}
            onClick={() => builder.goToAdjacent("previous")}>
            <ArrowLeft aria-hidden="true" />
            <span className={cn("truncate", levelUpSummary && "max-sm:sr-only")}>{t("previous")}</span>
          </Button>
          {hasNext ? (
            <Button
              type="button"
              variant="accent"
              className="min-w-0 flex-1 sm:flex-none"
              disabled={nextBlocked}
              onClick={() => builder.goToAdjacent("next")}>
              {t("next")}
              <ArrowRight aria-hidden="true" />
            </Button>
          ) : levelUpSummary && builder.targetLevel ? (
            <>
              <Button
                type="button"
                variant="secondary"
                className={cn("min-w-0 flex-1 sm:flex-none", COMPACT_BUTTON_CLASS)}
                disabled={blockingPages.length > 0 || builder.saving}
                aria-describedby={blockingPages.length ? blockingId : undefined}
                onClick={() => void builder.saveLevelUpDraft()}>
                <FilePen aria-hidden="true" />
                <span className="truncate max-sm:sr-only">{tLevelUp("saveDraft")}</span>
              </Button>
              {/* FR-character-level-up-draft — the summary was the recap: a simple confirmation, then applied. */}
              <ConfirmDialog
                title={tLevelUp("confirm.title", { level: builder.targetLevel })}
                description={tLevelUp("confirm.description", { level: builder.targetLevel })}
                confirmLabel={tLevelUp("confirm.confirm")}
                cancelLabel={tLevelUp("confirm.cancel")}
                confirmVariant="accent"
                onConfirm={() => {
                  const level = builder.targetLevel ?? 0;
                  void builder.validateLevelUp().then((result) => {
                    if (!result.ok) return;
                    toast.success(
                      tLevelUp("applied", {
                        name: formatCharacterName(result.updated),
                        level: result.updated.progression?.level ?? level,
                      }),
                    );
                  });
                }}>
                <Button
                  type="button"
                  variant="accent"
                  className="min-w-0 flex-1 sm:flex-none"
                  disabled={blockingPages.length > 0 || builder.saving}
                  aria-describedby={blockingPages.length ? blockingId : undefined}>
                  {builder.saving ? (
                    <Loader2
                      aria-hidden="true"
                      className="animate-spin"
                    />
                  ) : (
                    <Check aria-hidden="true" />
                  )}
                  <span className="truncate">{tLevelUp("apply", { level: builder.targetLevel })}</span>
                </Button>
              </ConfirmDialog>
            </>
          ) : builder.isGuest ? (
            // FR-character-builder-guest — End of the builder without an account: sign in, or download the PDF.
            <>
              <Button
                type="button"
                variant="secondary"
                className="min-w-0 flex-none"
                disabled={blockingPages.length > 0}
                aria-label={tGuest("download")}
                aria-describedby={blockingPages.length ? blockingId : undefined}
                aria-haspopup="dialog"
                onClick={() => setGuestPdfOpen(true)}>
                <FileDown aria-hidden="true" />
                {/* « PDF » below `sm` (the full label stays the accessible name), full label above. */}
                <span className="truncate sm:hidden">{tGuest("downloadShort")}</span>
                <span className="hidden truncate sm:inline">{tGuest("download")}</span>
              </Button>
              <Button
                type="button"
                variant="accent"
                className="min-w-0 flex-1 sm:flex-none max-sm:basis-full"
                onClick={() => {
                  trackFunnel("guest_sign_in_clicked", { location: "builder" });
                  loginHere();
                }}>
                {/* Save icon: the login icon belongs to « Se connecter » only (FR-character-builder-guest). */}
                <Save aria-hidden="true" />
                <span className="truncate">{tGuest("signIn")}</span>
              </Button>
            </>
          ) : (
            <Button
              type="button"
              variant="accent"
              className="min-w-0 flex-1 sm:flex-none max-sm:basis-full"
              disabled={blockingPages.length > 0}
              aria-describedby={blockingPages.length ? blockingId : undefined}
              onClick={builder.finish}>
              <span className="truncate">{t("continue")}</span>
              <ArrowRight aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>
    </>,
  );
}
