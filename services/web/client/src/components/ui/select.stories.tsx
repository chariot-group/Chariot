import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useTranslations } from "next-intl";

import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const THEMES = ["dark", "light", "system"] as const;

function ThemeSelect({ empty, disabled, invalid }: { empty?: boolean; disabled?: boolean; invalid?: boolean }) {
  const t = useTranslations("storybook");
  return (
    <div className="flex max-w-xs flex-col gap-2">
      <Label htmlFor="theme">{t("theme")}</Label>
      <Select
        defaultValue={empty ? undefined : "dark"}
        disabled={disabled}>
        <SelectTrigger
          id="theme"
          aria-invalid={invalid}
          className="w-full">
          <SelectValue placeholder={t("theme")} />
        </SelectTrigger>
        <SelectContent position="popper">
          {THEMES.map((theme) => (
            <SelectItem
              key={theme}
              value={theme}>
              {t(theme)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

/**
 * Closed list of choices, as in Profile preferences: `Label` above, full-width trigger. Use `SearchableSelect` for long lists and `ComboboxInput` when free text is allowed.
 */
const meta = { title: "UI/Forms/Select", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { render: () => <ThemeSelect /> };
export const Placeholder: Story = { render: () => <ThemeSelect empty /> };
export const Disabled: Story = { render: () => <ThemeSelect disabled /> };
export const Invalid: Story = { render: () => (
    <ThemeSelect
      empty
      invalid
    />
  ) };
