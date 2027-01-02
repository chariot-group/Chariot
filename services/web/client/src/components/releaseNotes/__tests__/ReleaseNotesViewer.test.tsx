import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  CurrentVersionBadge,
  formatReleaseDate,
  ReleaseNoteContent,
  ReleaseNotesViewer,
  resolveSelectedNote,
  VersionSelect,
  VersionSidebar,
} from "@/components/releaseNotes/ReleaseNotesViewer";
import { ALL_RELEASE_NOTES, CURRENT_APP_VERSION } from "@/data/release-notes";

vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("next/navigation", () => ({ usePathname: () => "/en" }));

const noop = () => {};

/** @see FR-release-notes (responsive version navigation) */
describe("ReleaseNotesModal version navigation", () => {
  it("nominal: mobile select is labelled and its closed value spaces the current dot", () => {
    const html = renderToStaticMarkup(
      <VersionSelect
        notes={ALL_RELEASE_NOTES}
        selectedVersion={ALL_RELEASE_NOTES[0].version}
        locale="en"
        onSelect={noop}
        label="Navigate to a previous version"
        currentVersion={ALL_RELEASE_NOTES[0].version}
        currentLabel="Current"
      />,
    );

    expect(html).toContain('aria-label="Navigate to a previous version"');
    expect(html).toContain('role="combobox"');
    expect(html).toContain("rounded-full");
    expect(html).toMatch(/class="flex items-center gap-1\.5">[^<]*<span[^>]*bg-accent/);
  });

  it("nominal: side navigation lists every version and only marks the selected one", () => {
    const selected = ALL_RELEASE_NOTES[1].version;
    const html = renderToStaticMarkup(
      <VersionSidebar
        notes={ALL_RELEASE_NOTES}
        selectedVersion={selected}
        locale="en"
        onSelect={noop}
        label="Versions"
        currentVersion={ALL_RELEASE_NOTES[0].version}
        currentLabel="Current"
      />,
    );

    expect(html).toMatch(/^<nav[^>]*aria-label="Versions"/);
    expect(html).toContain("hidden sm:block");
    expect(html.match(/<button/g)).toHaveLength(ALL_RELEASE_NOTES.length);
    expect(html.match(/aria-current="true"/g)).toHaveLength(1);
    expect(html).toMatch(new RegExp(`aria-current="true"[^>]*>.*?${selected.replace(/\./g, "\\.")}`));
    expect(html.match(/>Current</g)).toHaveLength(1);
    expect(html).toMatch(new RegExp(`${ALL_RELEASE_NOTES[0].version.replace(/\./g, "\\.")}<span[^>]*>.*?Current`));
  });

  it("edge: mobile current marker is a dot with a screen-reader label only", () => {
    const html = renderToStaticMarkup(
      <CurrentVersionBadge
        label="Current"
        compact
      />,
    );

    expect(html).toContain("rounded-full bg-accent");
    expect(html).toContain('<span class="sr-only">Current</span>');
    expect(html).not.toContain("border-accent");
  });

  it("edge: an unknown version falls back to the latest note", () => {
    expect(resolveSelectedNote(ALL_RELEASE_NOTES, "0.0.0-unknown")).toBe(ALL_RELEASE_NOTES[0]);
    expect(resolveSelectedNote(ALL_RELEASE_NOTES, ALL_RELEASE_NOTES[2].version)).toBe(ALL_RELEASE_NOTES[2]);
  });

  it("failure: no notes resolves to undefined instead of throwing", () => {
    expect(resolveSelectedNote([], CURRENT_APP_VERSION)).toBeUndefined();
  });
});

describe("ReleaseNotesViewer", () => {
  const labels = { versionsNav: "Versions", versionSelect: "Choose a version", latest: "Current" };

  it("edge: a note written before a language was added is shown in English", () => {
    const older = ALL_RELEASE_NOTES.find((note) => !note.translations.de)!;
    const render = (locale: "de" | "en") =>
      renderToStaticMarkup(
        <ReleaseNoteContent
          note={older}
          locale={locale}
          versionPicker={null}
        />,
      );
    expect(older).toBeDefined();
    expect(render("de")).toContain(renderToStaticMarkup(<>{older.translations.en.title}</>));
  });

  it("nominal: starts on the initial version, under the requested heading level", () => {
    const selected = ALL_RELEASE_NOTES[1];
    const html = renderToStaticMarkup(
      <ReleaseNotesViewer
        notes={ALL_RELEASE_NOTES}
        locale="en"
        initialVersion={selected.version}
        currentVersion={ALL_RELEASE_NOTES[0].version}
        labels={labels}
        headingLevel="h3"
      />,
    );
    expect(html).toContain(`<h3 class=`);
    expect(html).not.toContain("<h2");
    expect(html).toContain(selected.translations.en.highlights.length > 0 ? "<ul" : "");
    expect(html).toMatch(new RegExp(`aria-current="true"[^>]*><span[^>]*>${selected.version.replace(/\./g, "\\.")}`));
  });

  it("edge: the public appearance drops the popup frame and side bar, keeping the same content", () => {
    const props = {
      notes: ALL_RELEASE_NOTES,
      locale: "en" as const,
      initialVersion: ALL_RELEASE_NOTES[0].version,
      currentVersion: ALL_RELEASE_NOTES[0].version,
      labels,
    };
    const app = renderToStaticMarkup(<ReleaseNotesViewer {...props} />);
    const pub = renderToStaticMarkup(
      <ReleaseNotesViewer
        {...props}
        appearance="public"
      />,
    );
    // The popup keeps its look (FR-release-notes); the home page uses the public page styles (FR-public-site).
    expect(app).toContain("border-l-accent");
    expect(app).toContain("border-frame");
    expect(pub).not.toContain("border-l-accent");
    expect(pub).not.toContain("border-frame");
    // Chariot card for the note: no border, opaque card surface (FR-public-site — Chariot surfaces).
    expect(pub).toContain("rounded-[24px] text-card-foreground shadow-sm bg-card");
    expect(pub).not.toMatch(/border-white|bg-card\//);
    expect(pub).toContain('data-testid="release-highlight-dot"');
    expect(pub).not.toContain("bg-pink/15");
    expect(pub.match(/<li/g)?.length).toBe(app.match(/<li/g)?.length);
  });

  it("edge: dates are calendar days, the same whatever the time zone", () => {
    expect(formatReleaseDate("2026-11-13", "en")).toBe("13 Nov 2026");
  });

  it("failure: no notes renders nothing", () => {
    const html = renderToStaticMarkup(
      <ReleaseNotesViewer
        notes={[]}
        locale="en"
        initialVersion={CURRENT_APP_VERSION}
        currentVersion={CURRENT_APP_VERSION}
        labels={labels}
      />,
    );
    expect(html).toBe("");
  });
});
