import { NextIntlClientProvider } from "next-intl";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import CharacterTabs, { type CharacterTab } from "@/components/character/CharacterTabs";
import { Tabs } from "@/components/ui/tabs";

const messages = {
  characterDetail: {
    tabs: {
      general: "General",
      battle: "Battle",
      magic: "Magic",
      inventory: "Inventory",
      history: "History",
      companions: "Companions",
      listLabel: "Character sheet tabs",
      containsErrors: "This tab contains invalid fields",
    },
  },
};

const renderTabs = (
  activeTab: CharacterTab,
  tabsWithErrors?: Partial<Record<CharacterTab, boolean>>,
  tabs?: readonly CharacterTab[],
) =>
  renderToStaticMarkup(
    <NextIntlClientProvider
      locale="en"
      timeZone="UTC"
      messages={messages}>
      <Tabs value={activeTab}>
        <CharacterTabs
          activeTab={activeTab}
          tabsWithErrors={tabsWithErrors}
          tabs={tabs}
        />
      </Tabs>
    </NextIntlClientProvider>,
  );

const triggerOf = (html: string, label: string) =>
  html.match(new RegExp(`<button[^>]*>(?:(?!</button>).)*${label}(?:(?!</button>).)*</button>`))?.[0] ?? "";

describe("CharacterTabs — joined button group", () => {
  it("nominal: one rounded frame with joined, divided triggers and the domain color on the active tab", () => {
    const html = renderTabs("battle");
    const list = html.match(/<div[^>]*role="tablist"[^>]*>/)?.[0] ?? "";

    expect(list).toContain("gap-0");
    expect(list).toContain("rounded-[13px]");
    expect(list).toContain("overflow-hidden");
    expect(list).toContain("border-[0.5px] border-frame");
    expect(triggerOf(html, "Battle")).toContain("bg-red text-on-accent");
    expect(triggerOf(html, "Battle")).not.toContain("text-white");
    expect(triggerOf(html, "Battle")).toContain('aria-selected="true"');
    expect(triggerOf(html, "Magic")).toContain("rounded-none");
    expect(triggerOf(html, "Magic")).toContain("border-l-[0.5px] border-frame");
    expect(triggerOf(html, "Magic")).toContain("bg-transparent");
  });

  it("edge: the violet Companions tab uses the same text color as every other tab fill", () => {
    const html = renderTabs("companions", undefined, ["general", "companions"]);

    expect(triggerOf(html, "Companions")).toContain("bg-purple text-on-accent");
    expect(triggerOf(html, "Companions")).not.toContain("text-primary-foreground");
  });

  it("edge: no white outline on click, keyboard focus ring drawn inside the button", () => {
    const html = renderTabs("general");

    expect(html).not.toContain("focus:ring-white");
    expect(html).not.toContain("focus:ring ");
    expect(triggerOf(html, "General")).toContain("focus-visible:ring-inset");
  });

  it("edge: the focus ring is hidden after a pointer interaction, the divider keeps its color", () => {
    const html = renderTabs("general");

    expect(triggerOf(html, "General")).toContain("[[data-input-modality=pointer]_&amp;]:focus-visible:ring-0");
    expect(triggerOf(html, "General")).toContain("focus-visible:border-frame");
    expect(triggerOf(html, "General")).not.toContain("focus-visible:border-ring");
  });

  it("failure guard: an invalid tab keeps its error ring after a click", () => {
    const html = renderTabs("general", { magic: true });

    expect(triggerOf(html, "Magic")).toContain("ring-red/80");
    expect(triggerOf(html, "Magic")).not.toContain("focus-visible:ring-0");
  });

  it("edge: on narrow screens the rounded frame scrolls with the tabs, without a visible scrollbar", () => {
    const html = renderTabs("general");
    const scroller = html.match(/<div class="scrollbar-none[^"]*">/)?.[0] ?? "";
    const list = html.match(/<div[^>]*role="tablist"[^>]*>/)?.[0] ?? "";

    expect(scroller).toContain("overflow-x-auto");
    expect(scroller).toContain("scrollbar-none");
    expect(scroller).toContain("max-w-full");
    expect(list).toContain("w-max");
    expect(list).not.toContain("overflow-x-auto");
  });

  it("failure: a tab with errors keeps a non-color indicator and an inset error ring", () => {
    const html = renderTabs("general", { magic: true });
    const magic = triggerOf(html, "Magic");

    expect(magic).toContain("ring-inset ring-red/80");
    expect(magic).toContain("data-invalid");
    expect(magic).toContain("This tab contains invalid fields");
  });
});
