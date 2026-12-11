import type { Locale } from "@/i18n/request";
import { WHATS_NEW_SECTION } from "@/content/public/whatsNew";
import { ALL_RELEASE_NOTES } from "@/data/release-notes/versions";
import { SectionAccent } from "@/components/public/home/publicTones";
import { ReleaseNotesViewer } from "@/components/releaseNotes/ReleaseNotesViewer";
import { PUBLIC_CONTAINER_CLASS } from "@/components/public/layout/publicContainer";
import { cn } from "@/lib/utils";
import { PUBLIC_SECTION_SURFACE_CLASS } from "@/components/public/PublicCard";

/** Most recent release note (by date), or `undefined` when there is none. */
export function latestReleaseNote(notes = ALL_RELEASE_NOTES) {
  return notes.reduce<(typeof notes)[number] | undefined>(
    (latest, note) => (!latest || note.date > latest.date ? note : latest),
    undefined,
  );
}

/** Release notes newest first, whatever the order of the data. */
export function releaseNotesNewestFirst(notes = ALL_RELEASE_NOTES) {
  return [...notes].sort((a, b) => b.date.localeCompare(a.date));
}

/**
 * Home page « What's new » section: the release notes viewer of the app popup, the latest note selected and rendered
 * on the server so the visible home content changes with every release (FR-public-site — Home page, section 7).
 */
export function LatestReleaseSection({
  locale,
  notes = ALL_RELEASE_NOTES,
}: {
  locale: Locale;
  notes?: typeof ALL_RELEASE_NOTES;
}) {
  const latest = latestReleaseNote(notes);
  if (!latest) return null;
  const content = WHATS_NEW_SECTION[locale];
  return (
    <section
      id="whats-new"
      data-analytics-section="whats-new"
      aria-labelledby="whats-new-title"
      className={cn("py-12 md:py-16 lg:py-20", PUBLIC_SECTION_SURFACE_CLASS.background)}>
      <div className={cn(PUBLIC_CONTAINER_CLASS, "flex flex-col gap-6 md:gap-8")}>
        <div className="flex flex-col gap-3">
          <h2
            id="whats-new-title"
            className="md:text-4xl text-xl font-bold">
            {content.title}
          </h2>
          <SectionAccent tone="pink" />
        </div>
        <ReleaseNotesViewer
          notes={releaseNotesNewestFirst(notes)}
          locale={locale}
          initialVersion={latest.version}
          currentVersion={latest.version}
          labels={content.viewer}
          headingLevel="h3"
          appearance="public"
          className="h-[28rem] lg:h-[32rem] flex-none"
        />
      </div>
    </section>
  );
}
