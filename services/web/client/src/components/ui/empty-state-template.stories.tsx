import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import * as React from "react";
import { useTranslations } from "next-intl";

import ListCard from "@/components/character/tabContents/shared/listCard/ListCard";
import Choice from "@/components/layout/Welcome/Choice";
import CharacterImage from "@public/welcome/character.webp";

function EmptyCard() {
  const uid = React.useId();
  const t = useTranslations("storybook");
  return (
    <ListCard
      headingId={`${uid}actions`}
      title={t("actions")}
      count={0}
      accentColor="text-red"
      className="max-w-md"
      expanded={false}
      onToggleAll={() => undefined}
      expandLabel={t("expandAll")}
      collapseLabel={t("collapseAll")}
      emptyLabel={t("noResults")}>
      {null}
    </ListCard>
  );
}

/** Empty list of the sidebar: one muted line at the place of the rows. */
function EmptySidebarList() {
  const t = useTranslations("storybook");
  return <div className="w-72 px-3 py-2 text-sm text-white/40">{t("noGroups")}</div>;
}

function Onboarding() {
  return (
    <div
      role="list"
      className="max-w-md pb-4">
      <Choice
        image={CharacterImage}
        realm="character"
        onClick={() => undefined}
      />
    </div>
  );
}

/**
 * Three levels of « nothing yet »: a sentence in the card (`ListCard` `emptyLabel`), a muted line in the
 * sidebar, an illustrated choice on first use (welcome screen). No illustration inside a list.
 */
const meta = { title: "UI/Templates/EmptyState", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const InCard: Story = { render: () => <EmptyCard /> };
export const InSidebar: Story = { render: () => <EmptySidebarList /> };
export const FirstUse: Story = { render: () => <Onboarding /> };
