import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import * as React from "react";
import { useTranslations } from "next-intl";

import { SearchableSelect } from "@/components/ui/searchable-select";

function Demo({ initial = null, disabled }: { initial?: string | null; disabled?: boolean }) {
  const uid = React.useId();
  const t = useTranslations("storybook");
  const [value, setValue] = React.useState<string | null>(initial);
  return (
    <div className="max-w-xs">
      <span
        id={`${uid}monster-label`}
        className="mb-2 block text-sm font-medium">
        {t("monster")}
      </span>
      <SearchableSelect
        aria-labelledby={`${uid}monster-label`}
        value={value}
        onChange={setValue}
        options={[
          { value: "goblin", label: t("goblin"), description: t("cr", { value: "1/4" }) },
          { value: "ogre", label: t("ogre"), description: t("cr", { value: "2" }) },
          { value: "dragon", label: t("dragon"), description: t("cr", { value: "24" }) },
        ]}
        placeholder={t("chooseMonster")}
        searchPlaceholder={t("search")}
        emptyText={t("noResult")}
        disabled={disabled}
        selectTrigger
        floating
      />
    </div>
  );
}

/**
 * Single choice in a long list, filtered by typing. Inside a dialog or a scrolling area add `floating`, so the
 * list is not clipped (encounter builder).
 */
const meta = { title: "UI/Forms/SearchableSelect", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Placeholder: Story = { render: () => <Demo /> };
export const Selected: Story = { render: () => <Demo initial="ogre" /> };
export const Disabled: Story = { render: () => (
    <Demo
      initial="ogre"
      disabled
    />
  ) };
export const LongLabel: Story = { render: () => <Demo initial="dragon" /> };
