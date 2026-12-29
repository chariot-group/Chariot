import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import * as React from "react";
import { useTranslations } from "next-intl";

import CharacterTabs from "@/components/character/CharacterTabs";
import { CHARACTER_TABS, type CharacterTab } from "@/components/character/characterTabsConfig";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

/** Same classes as `LIBRARY_TAB_TRIGGER_CLASS` in `SessionCommunityLibraryDialog`. */
const SEGMENT_CLASS =
  "rounded-[12px] border border-transparent px-3 py-2.5 text-sm font-semibold text-white/65 transition-all hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple/40 data-[state=active]:border-purple/60 data-[state=active]:bg-purple/25 data-[state=active]:text-white data-[state=active]:shadow-sm";

function Sheet({ error }: { error?: boolean }) {
  const [tab, setTab] = React.useState<CharacterTab>("general");
  return (
    <Tabs
      value={tab}
      onValueChange={(value) => setTab(value as CharacterTab)}>
      <CharacterTabs
        activeTab={tab}
        tabsWithErrors={error ? { battle: true } : undefined}
      />
      {CHARACTER_TABS.map((value) => (
        <TabsContent
          key={value}
          value={value}
          id={`${value}-content`}
        />
      ))}
    </Tabs>
  );
}

function Segmented() {
  const t = useTranslations("storybook");
  return (
    <Tabs
      defaultValue="official"
      className="max-w-md">
      <TabsList
        aria-label={t("library")}
        className="grid h-auto w-full grid-cols-3 gap-1 rounded-[15px] border border-white/10 bg-gray-middle-light/80 p-1">
        {(["official", "community", "mine"] as const).map((key) => (
          <TabsTrigger
            key={key}
            value={key}
            className={SEGMENT_CLASS}>
            {t(key)}
          </TabsTrigger>
        ))}
      </TabsList>
      {(["official", "community", "mine"] as const).map((key) => (
        <TabsContent
          key={key}
          value={key}>
          {t("libraryContent")}
        </TabsContent>
      ))}
    </Tabs>
  );
}

/**
 * The two tab patterns of the app: the character sheet tabs (`CharacterTabs`, joined group, domain colors) and the segmented tabs of dialogs (session community library). The unstyled `TabsList` look is not used as is. The concentration spell
 * dialog has its own pink segmented style (not unified yet).
 */
const meta = { title: "UI/Display/Tabs", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const CharacterSheet: Story = { render: () => <Sheet /> };
export const CharacterSheetWithError: Story = { render: () => <Sheet error /> };
export const DialogSegmented: Story = { render: () => <Segmented /> };
