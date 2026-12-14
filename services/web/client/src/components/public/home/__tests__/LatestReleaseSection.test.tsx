import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  LatestReleaseSection,
  latestReleaseNote,
  releaseNotesNewestFirst,
} from "@/components/public/home/LatestReleaseSection";
import { ALL_RELEASE_NOTES } from "@/data/release-notes/versions";

const escape = (text: string) => renderToStaticMarkup(<>{text}</>);

describe("home « What's new » section (FR-public-site — Home page, section 7)", () => {
  it("nominal: server-renders the latest note selected with all its highlights, beside every version", () => {
    const latest = latestReleaseNote()!;
    const html = renderToStaticMarkup(<LatestReleaseSection locale="fr" />);
    expect(html).toContain(`<h3 class=`);
    expect(html).toContain(escape(latest.translations.fr.title));
    expect(html).toContain(`<time dateTime="${latest.date}">`);
    // Every highlight of the selected note, none cut.
    for (const highlight of latest.translations.fr.highlights) expect(html).toContain(escape(highlight.text));
    // Side panel: one button per note, the latest one current and marked « Actuelle ».
    expect(html.match(/<nav[^>]*aria-label="Versions"/)).not.toBeNull();
    const nav = html.slice(html.indexOf("<nav"), html.indexOf("</nav>"));
    expect(nav.match(/<button/g)).toHaveLength(ALL_RELEASE_NOTES.length);
    expect(html).toMatch(new RegExp(`aria-current="true"[^>]*><span[^>]*>${latest.version.replace(/\./g, "\\.")}`));
    expect(html).toContain("Actuelle");
    // The viewer is self-sufficient: no link to the « What's new » page under it (reachable from the footer).
    expect(html).not.toContain('href="/fr/nouveautes"');
    expect(latest.date).toBe(
      ALL_RELEASE_NOTES.map((note) => note.date)
        .sort()
        .at(-1),
    );
  });

  it("edge: below sm a labelled version select replaces the side panel", () => {
    const html = renderToStaticMarkup(<LatestReleaseSection locale="en" />);
    expect(html).toContain('aria-label="Choose a version"');
    expect(html).toContain('role="combobox"');
    expect(html).toMatch(/<nav class="hidden [^"]*sm:flex/);
  });

  it("edge: lists and selects the newest note whatever the order of the data", () => {
    const notes = [ALL_RELEASE_NOTES[1], ALL_RELEASE_NOTES[0]];
    expect(latestReleaseNote(notes)?.version).toBe(ALL_RELEASE_NOTES[0].version);
    expect(releaseNotesNewestFirst(notes).map((note) => note.version)).toEqual([
      ALL_RELEASE_NOTES[0].version,
      ALL_RELEASE_NOTES[1].version,
    ]);
  });

  it("failure guard: no release note → no section", () => {
    expect(latestReleaseNote([])).toBeUndefined();
    expect(
      renderToStaticMarkup(
        <LatestReleaseSection
          locale="fr"
          notes={[]}
        />,
      ),
    ).toBe("");
  });
});
