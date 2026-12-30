import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import * as React from "react";
import { useTranslations } from "next-intl";

import { ComboboxInput } from "@/components/ui/combobox-input";
import { DamageTypeInput } from "@/components/ui/damage-type-input";
import { Label } from "@/components/ui/label";

function Demo({ filled, invalid }: { filled?: boolean; invalid?: boolean }) {
  const uid = React.useId();
  const t = useTranslations("storybook");
  const [value, setValue] = React.useState(filled ? t("evocation") : "");
  return (
    <div className="flex max-w-xs flex-col gap-2">
      <Label htmlFor={`${uid}school`}>{t("school")}</Label>
      <ComboboxInput
        id={`${uid}school`}
        value={value}
        onChange={setValue}
        suggestions={[t("abjuration"), t("divination"), t("evocation")]}
        placeholder={t("choose")}
        aria-invalid={invalid}
      />
    </div>
  );
}

function DamageDemo() {
  const uid = React.useId();
  const t = useTranslations("storybook");
  const [value, setValue] = React.useState("");
  return (
    <div className="flex max-w-xs flex-col gap-2">
      <Label htmlFor={`${uid}damage`}>{t("damageType")}</Label>
      <DamageTypeInput
        id={`${uid}damage`}
        value={value}
        onChange={setValue}
        placeholder={t("choose")}
      />
    </div>
  );
}

/**
 * Free text with suggestions: the typed value is accepted even when not listed. `DamageTypeInput` is this component preloaded with the damage types.
 */
const meta = { title: "UI/Forms/ComboboxInput", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Placeholder: Story = { render: () => <Demo /> };
export const Filled: Story = { render: () => <Demo filled /> };
export const Invalid: Story = { render: () => <Demo invalid /> };
export const DamageTypes: Story = { render: () => <DamageDemo /> };
