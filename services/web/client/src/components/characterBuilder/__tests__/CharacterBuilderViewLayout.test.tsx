import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import messages from "@/../messages/fr.json";

const builderState = vi.hoisted(() => ({ current: {} as Record<string, unknown> }));
vi.mock("@/hooks/useCharacterBuilder", () => ({ useCharacterBuilder: () => builderState.current }));
// The page fields pull the Codex client (env-bound); the frame only is tested here.
vi.mock("@/components/characterBuilder/BuilderPageFields", () => ({ BuilderPageFields: () => null }));
vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href}>{children}</a>,
}));

import CharacterBuilderView from "@/components/characterBuilder/CharacterBuilderView";

const render = (status: string, extra: Record<string, unknown> = {}) => {
  builderState.current = {
    status,
    evaluation: null,
    currentPage: null,
    breadcrumb: [],
    blockingPages: [],
    pageChanges: { added: [], removed: [] },
    rulesets: [],
    ruleset: null,
    locale: "fr",
    retry: vi.fn(),
    ...extra,
  };
  return renderToStaticMarkup(
    <NextIntlClientProvider
      locale="fr"
      messages={messages}>
      <CharacterBuilderView
        scope="test"
        formPath="/characters/new?fromBuilder=1"
        cancelPath="/characters"
        manualFormPath="/characters/new"
      />
    </NextIntlClientProvider>,
  );
};

/** Class attributes holding `marker`. */
const classesWith = (html: string, marker: string) =>
  [...html.matchAll(/class="([^"]*)"/g)].map((match) => match[1]).filter((value) => value.includes(marker));

describe("CharacterBuilderView layout — docs/design.md §5.3.10 (FR-ruleset-character-builder Layout)", () => {
  it("nominal: the content sits in a centered column capped at the wide page width (max-w-[1520px]), left-aligned, inside a full-width scroll area", () => {
    const html = render("loading");

    const columns = classesWith(html, "max-w-[1520px]");
    expect(columns).toHaveLength(1);
    expect(columns[0]).toContain("mx-auto");
    expect(columns[0]).toContain("w-full");
    expect(columns[0]).not.toMatch(/text-center|items-center/);
    // The scroll area keeps the full width (scrollbar at the edge of main), the column is inside it.
    const scroll = classesWith(html, "overflow-y-auto")[0];
    expect(scroll).not.toContain("max-w-[1520px]");
    expect(html.indexOf("overflow-y-auto")).toBeLessThan(html.indexOf("max-w-[1520px]"));
  });

  it("edge: the title stays inside the capped column on every state (empty state)", () => {
    const html = render("empty");

    const column = html.indexOf("max-w-[1520px]");
    expect(column).toBeGreaterThan(-1);
    expect(html.indexOf("<h1")).toBeGreaterThan(column);
  });

  it("failure guard: without footer actions (error state) no footer bar is rendered", () => {
    const html = render("error");

    expect(html).toContain('role="alert"');
    expect(html).not.toContain("<footer");
    expect(classesWith(html, "max-w-[1520px]")).toHaveLength(1);
  });
});
