import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import * as React from "react";
import { useTranslations } from "next-intl";

import { DamageTypeTagInput } from "@/components/ui/damage-type-tag-input";
import { Label } from "@/components/ui/label";
import { TagInput } from "@/components/ui/tag-input";

function Demo({ filled, invalid }: { filled?: boolean; invalid?: boolean }) {
  const uid = React.useId();
  const t = useTranslations("storybook");
  const [value, setValue] = React.useState<string[]>(filled ? [t("common"), t("elvish")] : []);
  return (
    <div className="flex max-w-xs flex-col gap-2">
      <Label htmlFor={`${uid}languages`}>{t("languages")}</Label>
      <TagInput
        id={`${uid}languages`}
        value={value}
        onChange={setValue}
        suggestions={[t("common"), t("elvish"), t("dwarvish")]}
        placeholder={t("addLanguage")}
        aria-invalid={invalid}
      />
    </div>
  );
}

function DamageDemo() {
  const uid = React.useId();
  const t = useTranslations("storybook");
  const [value, setValue] = React.useState<string[]>(["fire", "cold"]);
  return (
    <div className="flex max-w-xs flex-col gap-2">
      <Label htmlFor={`${uid}resistances`}>{t("resistances")}</Label>
      <DamageTypeTagInput
        id={`${uid}resistances`}
        value={value}
        onChange={setValue}
        placeholder={t("addType")}
      />
    </div>
  );
}

/**
 * List of values shown as removable tags, with suggestions and custom entries. `DamageTypeTagInput` is this component preloaded with the damage types.
 */
const meta = { title: "UI/Forms/TagInput", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Placeholder: Story = { render: () => <Demo /> };
export const Filled: Story = { render: () => <Demo filled /> };
export const Invalid: Story = { render: () => <Demo invalid /> };
export const DamageTypes: Story = { render: () => <DamageDemo /> };
