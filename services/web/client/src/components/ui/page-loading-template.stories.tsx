import type { Meta, StoryObj } from "@storybook/nextjs-vite";

import CharacterSheetSkeleton from "@/components/character/skeleton/CharacterSheetSkeleton";
import { PLAYER_CHARACTER_TABS } from "@/components/character/characterTabsConfig";

function SheetLoading() {
  return (
    <div className="flex h-[36rem] flex-col">
      <CharacterSheetSkeleton
        kind="player"
        activeTab="general"
        tabs={PLAYER_CHARACTER_TABS}
      />
    </div>
  );
}

/**
 * Loading state of a page: a skeleton with the frame of the final screen (header, tabs, cards, footer), so
 * nothing moves when the data arrives (FR-character-sheet-skeleton). `role="status"` and a hidden label.
 */
const meta = { title: "UI/Templates/PageLoading", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const CharacterSheet: Story = { render: () => <SheetLoading /> };
