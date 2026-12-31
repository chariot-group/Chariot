"use client";

import { useState, type ReactNode } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { ReleaseNote, SupportedLocale } from "@/data/release-notes";
import { LOCALE_REGIONS } from "@/i18n/request";
import { cn } from "@/lib/utils";
import { publicCardClass } from "@/components/public/PublicCard";

/**
 * Release notes viewer: version side panel (a select below `sm`) and the selected note. Shared by the app « What's
 * new » popup and the public home page section, so both stay identical.
 * @see FR-release-notes, FR-public-site — Home page, section 8
 */

/**
 * `app`: the release notes popup (FR-release-notes). `public`: the home page section, drawn with the public page
 * styles (soft borders, rounded version items, colored check marks) instead of the popup frame.
 */
export type ReleaseNotesAppearance = "app" | "public";

export interface ReleaseNotesViewerLabels {
  /** Accessible name of the version side panel. */
  versionsNav: string;
  /** Accessible name of the version select (below `sm`). */
  versionSelect: string;
  /** Badge of the current version. */
  latest: string;
}

/** Dates are calendar days (`YYYY-MM-DD`): formatted in UTC so server and browser render the same day. */
export function formatReleaseDate(isoDate: string, locale: SupportedLocale): string {
  return new Date(isoDate).toLocaleDateString(locale === "en" ? "en-GB" : LOCALE_REGIONS[locale], {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

interface VersionNavProps {
  notes: ReleaseNote[];
  selectedVersion: string;
  locale: SupportedLocale;
  onSelect: (v: string) => void;
  label: string;
  currentVersion: string;
  currentLabel: string;
}

export function CurrentVersionBadge({ label, compact = false }: { label: string; compact?: boolean }) {
  if (compact) {
    return (
      <span
        className="inline-block w-1.5 h-1.5 shrink-0 rounded-full bg-accent"
        title={label}>
        <span className="sr-only">{label}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex shrink-0 items-center gap-1 text-[10px] lg:text-[11px] font-normal text-primary-light bg-accent/10 border border-accent/25 rounded-full px-1.5 py-0.5 leading-none">
      <span
        className="w-1 h-1 rounded-full bg-accent"
        aria-hidden="true"
      />
      {label}
    </span>
  );
}

export function resolveSelectedNote(notes: ReleaseNote[], version: string): ReleaseNote | undefined {
  return notes.find((n) => n.version === version) ?? notes[0];
}

export function VersionSelect({
  notes,
  selectedVersion,
  locale,
  onSelect,
  label,
  currentVersion,
  currentLabel,
}: VersionNavProps) {
  const selectedNote = resolveSelectedNote(notes, selectedVersion);

  return (
    <Select
      value={selectedVersion}
      onValueChange={onSelect}>
      <SelectTrigger
        size="sm"
        aria-label={label}
        className="data-[size=sm]:h-7 max-w-full gap-1 rounded-full bg-white/[0.05] px-2.5 py-0 text-[11px] text-white/60 shadow-none">
        <SelectValue>
          {selectedNote && (
            <span className="flex items-center gap-1.5">
              {selectedNote.version} · {formatReleaseDate(selectedNote.date, locale)}
              {selectedNote.version === currentVersion && (
                <CurrentVersionBadge
                  label={currentLabel}
                  compact
                />
              )}
            </span>
          )}
        </SelectValue>
      </SelectTrigger>
      <SelectContent
        position="popper"
        align="start"
        scrollButtons="overlay"
        className="max-h-[min(15rem,var(--radix-select-content-available-height))]">
        {notes.map((note) => (
          <SelectItem
            key={note.version}
            value={note.version}>
            {note.version} · {formatReleaseDate(note.date, locale)}
            {note.version === currentVersion && (
              <CurrentVersionBadge
                label={currentLabel}
                compact
              />
            )}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function VersionSidebar({
  notes,
  selectedVersion,
  locale,
  onSelect,
  label,
  currentVersion,
  currentLabel,
  appearance = "app",
}: VersionNavProps & { appearance?: ReleaseNotesAppearance }) {
  const isPublic = appearance === "public";
  return (
    <nav
      className={cn(
        "hidden sm:block w-[148px] lg:w-[180px] shrink-0 overflow-y-auto cursor-default",
        isPublic
          ? "sm:flex sm:flex-col sm:gap-1 pr-1 lg:w-[200px] scrollbar-none"
          : `border-r border-frame
        [&::-webkit-scrollbar]:w-1.5
        [&::-webkit-scrollbar-track]:bg-transparent
        [&::-webkit-scrollbar-thumb]:bg-scrollbar-thumb
        [&::-webkit-scrollbar-thumb]:rounded-full
        [&::-webkit-scrollbar-thumb]:cursor-pointer`,
      )}
      aria-label={label}>
      {notes.map((note) => {
        const isActive = note.version === selectedVersion;
        return (
          <button
            key={note.version}
            type="button"
            aria-current={isActive ? "true" : undefined}
            onClick={() => onSelect(note.version)}
            className={cn(
              "w-full shrink-0 text-left transition-colors cursor-pointer",
              isPublic
                ? cn(
                    // Chariot card surface for the selected note, no border (FR-public-site — Chariot surfaces).
                    "rounded-[15px] px-4 py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white",
                    isActive ? "bg-card text-white" : "text-muted-foreground hover:text-white",
                  )
                : cn(
                    "px-4 py-3 lg:px-5 lg:py-4 border-l-[3px]",
                    isActive
                      ? "border-l-accent bg-white/[0.05] text-white/90"
                      : "border-l-transparent text-white/35 hover:text-white/65 hover:bg-white/[0.03]",
                  ),
            )}>
            <span className="flex flex-wrap items-center gap-1.5 text-xs lg:text-sm font-medium leading-none mb-1 lg:mb-1.5">
              {note.version}
              {note.version === currentVersion && <CurrentVersionBadge label={currentLabel} />}
            </span>
            <span
              className={cn("block text-[11px] lg:text-xs leading-none", isPublic ? "text-white/45" : "text-white/30")}>
              {formatReleaseDate(note.date, locale)}
            </span>
          </button>
        );
      })}
    </nav>
  );
}

export function ReleaseNoteContent({
  note,
  locale,
  versionPicker,
  headingLevel = "h2",
  appearance = "app",
}: {
  note: ReleaseNote;
  locale: SupportedLocale;
  versionPicker: ReactNode;
  /** `h3` when the viewer sits under a section `h2` (public home page). */
  headingLevel?: "h2" | "h3";
  appearance?: ReleaseNotesAppearance;
}) {
  const translation = note.translations[locale] ?? note.translations.en;
  const Heading = headingLevel;
  const isPublic = appearance === "public";
  return (
    <div className="flex flex-1 flex-col min-h-0">
      <div
        className={cn(
          "pl-5 pr-12 pt-5 pb-3 sm:pr-5 sm:pb-4 lg:px-8 lg:pt-7 lg:pb-5 border-b shrink-0",
          isPublic ? "border-border" : "border-frame",
        )}>
        <Heading className="text-base sm:text-[15px] lg:text-xl font-medium text-white/90 leading-snug lg:leading-snug">
          {translation.title}
        </Heading>
        <div className="mt-1.5 lg:mt-2.5 flex items-center gap-2 lg:gap-2.5">
          <div className="sm:hidden min-w-0">{versionPicker}</div>
          <p className="hidden sm:block text-[11px] lg:text-sm text-white/30">
            <time dateTime={note.date}>{formatReleaseDate(note.date, locale)}</time>
          </p>
        </div>
      </div>

      <div
        className="flex-1 min-h-0 overflow-y-auto px-5 py-4 lg:px-8 lg:py-6
          [&::-webkit-scrollbar]:w-1.5
          [&::-webkit-scrollbar-track]:bg-transparent
          [&::-webkit-scrollbar-thumb]:bg-scrollbar-thumb
          [&::-webkit-scrollbar-thumb]:rounded-full">
        <ul
          className="flex flex-col gap-2.5 lg:gap-4"
          aria-label={translation.title}>
          {translation.highlights.map((highlight, index) => (
            <li
              key={index}
              className="flex items-start gap-2.5 lg:gap-3.5">
              {isPublic ? (
                <span
                  aria-hidden="true"
                  data-testid="release-highlight-dot"
                  className="mt-2 size-1.5 shrink-0 rounded-full bg-pink lg:mt-2.5"
                />
              ) : (
                <svg
                  className="mt-0.5 lg:mt-1 shrink-0 text-primary-light/70 size-3 lg:size-4"
                  viewBox="0 0 12 12"
                  fill="none"
                  aria-hidden="true">
                  <path
                    d="M2.5 6h7M6.5 3.5 9 6l-2.5 2.5"
                    stroke="currentColor"
                    strokeWidth="1.25"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
              <span
                className={cn(
                  "text-sm lg:text-base leading-relaxed lg:leading-relaxed",
                  isPublic ? "text-white/80" : "text-white/60",
                )}>
                {highlight.text}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** Side panel + selected note; the selection starts on `initialVersion` (or the first note). */
export function ReleaseNotesViewer({
  notes,
  locale,
  initialVersion,
  currentVersion,
  labels,
  headingLevel,
  className,
  contentId,
  appearance = "app",
}: {
  notes: ReleaseNote[];
  locale: SupportedLocale;
  initialVersion: string;
  currentVersion: string;
  labels: ReleaseNotesViewerLabels;
  headingLevel?: "h2" | "h3";
  className?: string;
  /** Id of the note area (the popup points `aria-describedby` at it). */
  contentId?: string;
  appearance?: ReleaseNotesAppearance;
}) {
  const [selectedVersion, setSelectedVersion] = useState<string>(initialVersion);
  const note = resolveSelectedNote(notes, selectedVersion);
  if (!note) return null;
  const navProps = {
    notes,
    selectedVersion: note.version,
    locale,
    onSelect: setSelectedVersion,
    currentVersion,
    currentLabel: labels.latest,
  };

  return (
    <div className={cn("flex flex-1 min-h-0", appearance === "public" && "sm:gap-4 lg:gap-6", className)}>
      <VersionSidebar
        {...navProps}
        label={labels.versionsNav}
        appearance={appearance}
      />
      <div
        id={contentId}
        className={cn(
          "flex-1 flex flex-col min-w-0 min-h-0",
          appearance === "public" && cn("overflow-hidden", publicCardClass()),
        )}>
        <ReleaseNoteContent
          note={note}
          locale={locale}
          headingLevel={headingLevel}
          appearance={appearance}
          versionPicker={
            <VersionSelect
              {...navProps}
              label={labels.versionSelect}
            />
          }
        />
      </div>
    </div>
  );
}
