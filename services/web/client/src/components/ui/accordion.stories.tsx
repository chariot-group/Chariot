import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import * as React from "react";
import { useTranslations } from "next-intl";

import ListCard from "@/components/character/tabContents/shared/listCard/ListCard";
import ListRow from "@/components/character/tabContents/shared/listCard/ListRow";
import { Accordion } from "@/components/ui/accordion";

const ROWS = ["longsword", "longbow"] as const;

function ActionList({ initial = [] }: { initial?: string[] }) {
  const t = useTranslations("storybook");
  const [open, setOpen] = React.useState<string[]>(initial);
  return (
    <ListCard
      headingId="story-actions"
      title={t("actions")}
      count={ROWS.length}
      accentColor="text-red"
      className="max-w-md"
      expanded={open.length > 0}
      onToggleAll={() => setOpen(open.length > 0 ? [] : [...ROWS])}
      expandLabel={t("expandAll")}
      collapseLabel={t("collapseAll")}
      emptyLabel={t("noResults")}>
      <Accordion
        type="multiple"
        value={open}
        onValueChange={setOpen}
        className="w-full">
        {ROWS.map((key) => (
          <ListRow
            key={key}
            value={key}
            triggerId={`story-${key}`}
            name={t(key)}
            meta={[t("attackBonus"), t("damage")]}
            triggerLabel={t(key)}
            isOpen={open.includes(key)}>
            <p>{t("weaponDescription")}</p>
          </ListRow>
        ))}
      </Accordion>
    </ListCard>
  );
}

/**
 * Expandable rows. In the app they are list rows of a card (`ListCard` + `ListRow`, FR-character-list-card):
 * several can stay open, and the header button expands or collapses them all.
 */
const meta = { title: "UI/Display/Accordion", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = { render: () => <ActionList /> };
export const Expanded: Story = { render: () => <ActionList initial={["longsword"]} /> };
