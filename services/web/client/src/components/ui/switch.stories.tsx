import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import * as React from "react";
import { useTranslations } from "next-intl";

import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

function Preferences({ disabled }: { disabled?: boolean }) {
  const uid = React.useId();
  const t = useTranslations("storybook");
  return (
    <div className="flex flex-col gap-4">
      {(["newsletter", "fieldHelp"] as const).map((key, index) => (
        <div
          key={key}
          className="flex items-center gap-2">
          <Switch
            id={`${uid}${key}`}
            defaultChecked={index === 0}
            disabled={disabled}
          />
          <Label htmlFor={`${uid}${key}`}>{t(key)}</Label>
        </div>
      ))}
    </div>
  );
}

/** As in the profile: the switch is disabled and `aria-busy` while the setting is saved. */
function Saving() {
  const uid = React.useId();
  const t = useTranslations("storybook");
  const [checked, setChecked] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  return (
    <div className="flex items-center gap-2">
      <Switch
        id={`${uid}saved-setting`}
        checked={checked}
        disabled={saving}
        aria-busy={saving}
        onCheckedChange={(next) => {
          setChecked(next);
          setSaving(true);
          window.setTimeout(() => setSaving(false), 1500);
        }}
      />
      <Label htmlFor={`${uid}saved-setting`}>{t("newsletter")}</Label>
    </div>
  );
}

/**
 * On/off setting applied immediately, as in Profile preferences: switch then clickable `Label`, disabled and
 * `aria-busy` while saving (FR-frontend-button-system, two-state controls).
 */
const meta = { title: "UI/Forms/Switch", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Preference: Story = { render: () => <Preferences /> };
export const SavingState: Story = { render: () => <Saving /> };
export const Disabled: Story = { render: () => <Preferences disabled /> };
