import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import * as React from "react";
import { useTranslations } from "next-intl";

import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

const FIELDS = ["hitPoints", "armorClass", "conditions"] as const;

type RowProps = {
  id: string;
  label: string;
  checked: boolean | "indeterminate";
  disabled?: boolean;
  onChange?: (checked: boolean) => void;
};

function Row({ id, label, checked, disabled, onChange }: RowProps) {
  return (
    <div className="flex items-center gap-3">
      <Checkbox
        id={id}
        className="size-5"
        checked={checked}
        disabled={disabled}
        onCheckedChange={(value) => onChange?.(value === true)}
      />
      <Label htmlFor={id}>{label}</Label>
    </div>
  );
}

function VisibilityList() {
  const t = useTranslations("storybook");
  const [visible, setVisible] = React.useState(true);
  const [fields, setFields] = React.useState<Record<string, boolean>>({ hitPoints: true });
  return (
    <div className="flex flex-col gap-3">
      <Row
        id="show-row"
        label={t("showRow")}
        checked={visible}
        onChange={setVisible}
      />
      <div className="ml-8 flex flex-col gap-3">
        {FIELDS.map((key) => (
          <Row
            key={key}
            id={key}
            label={t(key)}
            checked={Boolean(fields[key])}
            disabled={!visible}
            onChange={(value) => setFields((current) => ({ ...current, [key]: value }))}
          />
        ))}
      </div>
    </div>
  );
}

function Single({ checked, disabled }: { checked: boolean | "indeterminate"; disabled?: boolean }) {
  const t = useTranslations("storybook");
  return (
    <Row
      id="single"
      label={t("selectAll")}
      checked={checked}
      disabled={disabled}
    />
  );
}

/**
 * Multiple selection, as in the initiative tracker visibility dialogs: `size-5` box, clickable `Label`, dependent options disabled with their parent. For an immediate on/off setting use `Switch`.
 */
const meta = { title: "UI/Forms/Checkbox", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const OptionList: Story = { render: () => <VisibilityList /> };
export const Indeterminate: Story = { render: () => <Single checked="indeterminate" /> };
export const Disabled: Story = { render: () => (
    <Single
      checked
      disabled
    />
  ) };
