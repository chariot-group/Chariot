import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import * as React from "react";
import { useTranslations } from "next-intl";

import { LabelWithHelp } from "@/components/character/fieldHelp/CharacterFieldHelp";
import { FieldHelp } from "@/components/ui/field-help";
import { Input } from "@/components/ui/input";

/** Character sheet fields: `LabelWithHelp` keeps the button next to the label, never inside it. */
function ArmorClass() {
  const uid = React.useId();
  const t = useTranslations("storybook");
  return (
    <div className="flex max-w-xs flex-col gap-2">
      <LabelWithHelp
        field="armorClass"
        htmlFor={`${uid}armor-class`}
        className="text-sm font-medium">
        {t("armorClass")}
      </LabelWithHelp>
      <Input
        id={`${uid}armor-class`}
        inputMode="numeric"
        defaultValue={15}
      />
    </div>
  );
}

/** Outside the sheet, `FieldHelp` receives its own texts. */
function Standalone() {
  const t = useTranslations("storybook");
  return (
    <div className="flex items-center gap-1">
      <span className="text-sm font-medium">{t("armorClass")}</span>
      <FieldHelp
        title={t("armorClass")}
        buttonLabel={t("helpButton")}
        description={t("helpText")}
        rulesTitle={t("rules")}
        rules={[t("rule1"), t("rule2")]}
      />
    </div>
  );
}

/**
 * « ? » help of a form field (FR-character-field-help): same popover on every device, never inside the label.
 */
const meta = { title: "UI/Overlays/FieldHelp", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Direct: Story = { render: () => <Standalone /> };
export const WithField: Story = { render: () => <ArmorClass /> };
