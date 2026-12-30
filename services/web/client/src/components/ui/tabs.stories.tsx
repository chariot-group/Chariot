import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import * as React from "react";
import { useTranslations } from "next-intl";

import CharacterTabs from "@/components/character/CharacterTabs";
import { CHARACTER_TABS, type CharacterTab } from "@/components/character/characterTabsConfig";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  segmentedTabsListClassName,
  segmentedTabsTriggerClassName,
} from "@/components/ui/tabs";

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
        className={`${segmentedTabsListClassName} grid-cols-3`}>
        {(["official", "community", "mine"] as const).map((key) => (
          <TabsTrigger
            key={key}
            value={key}
            className={segmentedTabsTriggerClassName}>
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
 * The two tab patterns of the app: the character sheet tabs (`CharacterTabs`, joined group, domain colors) and the segmented tabs of dialogs
 * (session community library, concentration spell), active option in `primary`. The unstyled `TabsList` look is not used
 * as is.
 */
const meta = { title: "UI/Display/Tabs", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const CharacterSheet: Story = { render: () => <Sheet /> };
export const CharacterSheetWithError: Story = { render: () => <Sheet error /> };
export const DialogSegmented: Story = { render: () => <Segmented /> };
