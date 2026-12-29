import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import * as React from "react";
import { useTranslations } from "next-intl";

import { Label } from "@/components/ui/label";
import { QuickNumberCalculator } from "@/components/ui/quick-number-calculator";

function HitPoints({ disabled }: { disabled?: boolean }) {
  const uid = React.useId();
  const t = useTranslations("storybook");
  const [value, setValue] = React.useState(24);
  return (
    <div className="flex max-w-[12rem] flex-col gap-2 pb-32">
      <Label htmlFor={`${uid}current-hp`}>{t("currentHp")}</Label>
      <QuickNumberCalculator
        value={value}
        currentValue={value}
        min={0}
        max={40}
        disabled={disabled}
        onValueChange={setValue}
        onApply={setValue}
        inputProps={{ id: `${uid}current-hp` }}
      />
    </div>
  );
}

/**
 * Numeric field with a calculator (add, subtract, set), used for hit points.
 */
const meta = { title: "UI/Forms/QuickNumberCalculator", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { render: () => <HitPoints /> };
export const Disabled: Story = { render: () => <HitPoints disabled /> };
