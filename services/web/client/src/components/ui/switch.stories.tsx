import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useTranslations } from "next-intl";

import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

function Preferences({ disabled }: { disabled?: boolean }) {
  const t = useTranslations("storybook");
  return (
    <div className="flex flex-col gap-4">
      {(["newsletter", "fieldHelp"] as const).map((key, index) => (
        <div
          key={key}
          className="flex items-center gap-2">
          <Switch
            id={key}
            defaultChecked={index === 0}
            disabled={disabled}
          />
          <Label htmlFor={key}>{t(key)}</Label>
        </div>
      ))}
    </div>
  );
}

/**
 * On/off setting applied immediately, as in Profile preferences: switch then clickable `Label` (FR-frontend-button-system, two-state controls).
 */
const meta = { title: "UI/Forms/Switch", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Preference: Story = { render: () => <Preferences /> };
export const Disabled: Story = { render: () => <Preferences disabled /> };
