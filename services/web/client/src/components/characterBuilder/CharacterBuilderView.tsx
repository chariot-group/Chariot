"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, ArrowLeft, ArrowRight, Loader2, RefreshCw, ScrollText } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { SCROLLBAR_CLASS } from "@/components/ui/scrollbar";
import { cn } from "@/lib/utils";
import { Link } from "@/i18n/navigation";
import { BuilderBreadcrumb } from "@/components/characterBuilder/BuilderBreadcrumb";
import { BuilderPageFields } from "@/components/characterBuilder/BuilderPageFields";
import { BuilderPhotoContext } from "@/components/characterBuilder/BuilderPhotoContext";
import { BuilderCancelButton } from "@/components/characterBuilder/BuilderCancelButton";
import { useCharacterBuilder, type UseCharacterBuilderOptions } from "@/hooks/useCharacterBuilder";
import { adjacentPageKey, droppedAnswerIssues, pageErrorFields } from "@/lib/characterBuilder/builderNavigation";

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
 * and the hand-over to the Player creation form.
 * @see FR-ruleset-character-builder — Web builder UI
 */
export default function CharacterBuilderView(options: UseCharacterBuilderOptions & { manualFormPath: string }) {
  const t = useTranslations("characterBuilder");
  const builder = useCharacterBuilder(options);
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
      aria-busy={busy || undefined}>
      <div className={BUILDER_SCROLL_CLASS}>
        <div className={BUILDER_COLUMN_CLASS}>
          <header className="flex min-w-0 flex-col gap-1">
            <h1 className="flex items-center gap-2 text-2xl font-semibold text-white sm:text-3xl">
              <ScrollText
                className="size-6 shrink-0 text-primary-light"
                aria-hidden="true"
              />
              {t("title")}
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
        <BuilderPhotoContext.Provider value={{ photo: builder.photo, setPhotoFile: builder.setPhotoFile }}>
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
    </>,
    false,
    // One line on every width: each button shares the phone width (`flex-1 basis-0`), natural widths from `sm`.
    <div className="flex items-center gap-2 sm:justify-between">
      <BuilderCancelButton
        answers={builder.answers}
        onCancel={builder.cancel}
        className="min-w-0 flex-1 basis-0 sm:flex-none sm:basis-auto"
      />
      <div className="flex min-w-0 flex-[2] basis-0 gap-2 sm:flex-none sm:basis-auto">
        <Button
          type="button"
          variant="secondary"
          className="min-w-0 flex-1 sm:flex-none"
          disabled={!hasPrevious}
          onClick={() => builder.goToAdjacent("previous")}>
          <ArrowLeft aria-hidden="true" />
          {t("previous")}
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
        ) : (
          <Button
            type="button"
            variant="accent"
            className="min-w-0 flex-1 sm:flex-none"
            disabled={blockingPages.length > 0}
            aria-describedby={blockingPages.length ? blockingId : undefined}
            onClick={builder.finish}>
            {t("continue")}
            <ArrowRight aria-hidden="true" />
          </Button>
        )}
      </div>
    </div>,
  );
}
