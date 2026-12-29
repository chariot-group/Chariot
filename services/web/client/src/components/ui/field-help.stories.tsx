import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useTranslations } from "next-intl";

import { FieldHelp } from "@/components/ui/field-help";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function ArmorClass() {
  const t = useTranslations("storybook");
  return (
    <div className="flex max-w-xs flex-col gap-2">
      <div className="flex items-center gap-1.5">
        <Label htmlFor="armor-class">{t("armorClass")}</Label>
        <FieldHelp
          title={t("armorClass")}
          buttonLabel={t("helpButton")}
          description={t("helpText")}
          rulesTitle={t("rules")}
          rules={[t("rule1"), t("rule2")]}
        />
      </div>
      <Input
        id="armor-class"
        type="number"
        defaultValue={15}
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

export const WithField: Story = { render: () => <ArmorClass /> };
