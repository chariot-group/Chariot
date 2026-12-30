import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import * as React from "react";
import { useTranslations } from "next-intl";

import { MultiSelect } from "@/components/ui/multi-select";

function Demo({ initial = [], locked }: { initial?: string[]; locked?: boolean }) {
  const t = useTranslations("storybook");
  const [value, setValue] = React.useState<string[]>(initial);
  return (
    <div className="max-w-xs">
      <MultiSelect
        value={value}
        onChange={setValue}
        options={[
          { value: "a", label: t("group1") },
          { value: "b", label: t("group2") },
          { value: "c", label: t("group3") },
        ]}
        placeholder={t("groups")}
        selectAllLabel={t("selectAll")}
        disabledValues={locked ? ["a"] : undefined}
        disabledTooltip={locked ? t("mandatoryGroup") : undefined}
      />
    </div>
  );
}

/**
 * Multiple choice without a text field (no mobile keyboard), as in the battle configuration dialog.
 */
const meta = { title: "UI/Forms/MultiSelect", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Placeholder: Story = { render: () => <Demo /> };
export const Selected: Story = { render: () => <Demo initial={["a", "b"]} /> };
export const MandatoryOption: Story = { render: () => (
    <Demo
      initial={["a"]}
      locked
    />
  ) };
