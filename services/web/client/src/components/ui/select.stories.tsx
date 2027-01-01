import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import * as React from "react";
import { useTranslations } from "next-intl";

import { Ruler } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { FieldError } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";

const THEMES = ["dark", "light", "system"] as const;

function ThemeSelect({ empty, disabled, invalid }: { empty?: boolean; disabled?: boolean; invalid?: boolean }) {
  const uid = React.useId();
  const t = useTranslations("storybook");
  return (
    <div className="flex max-w-xs flex-col gap-2">
      <Label htmlFor={`${uid}theme`}>{t("theme")}</Label>
      <Select
        defaultValue={empty ? undefined : "dark"}
        disabled={disabled}>
        <SelectTrigger
          id={`${uid}theme`}
          aria-invalid={invalid}
          aria-describedby={invalid ? `${uid}theme-error` : undefined}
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
      {invalid ? <FieldError id={`${uid}theme-error`}>{t("required")}</FieldError> : null}
    </div>
  );
}

/** Character sheet "size": borderless trigger inside a tinted wrapper with its icon. */
function InlineSelect() {
  const uid = React.useId();
  const t = useTranslations("storybook");
  return (
    <div className="flex w-fit flex-col gap-2">
      <Label htmlFor={`${uid}size`}>{t("size")}</Label>
      <div className="flex items-center gap-1 rounded-[15px] bg-gray-middle-light pl-2">
        <Ruler
          size={20}
          className="shrink-0 text-white"
          aria-hidden="true"
        />
        <Select defaultValue="sizeMedium">
          <SelectTrigger
            id={`${uid}size`}
            className="border-none bg-transparent">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {(["sizeSmall", "sizeMedium", "sizeLarge"] as const).map((key) => (
                <SelectItem
                  key={key}
                  value={key}>
                  {t(key)}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

/** Compact trigger (`size="sm"`) with titled groups. */
function GroupedSelect() {
  const t = useTranslations("storybook");
  return (
    <Select defaultValue="dark">
      <SelectTrigger
        size="sm"
        aria-label={t("theme")}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          <SelectLabel>{t("theme")}</SelectLabel>
          {THEMES.map((theme) => (
            <SelectItem
              key={theme}
              value={theme}>
              {t(theme)}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

/** In a dialog the list always opens below its field, whatever the requested `position`. */
function DialogSelect() {
  const t = useTranslations("storybook");
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="secondary">{t("theme")}</Button>
      </DialogTrigger>
      <DialogContent
        className="sm:max-w-md"
        aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{t("theme")}</DialogTitle>
        </DialogHeader>
        <GroupedSelect />
      </DialogContent>
    </Dialog>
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
export const InlineWithIcon: Story = { render: () => <InlineSelect /> };
export const SmallWithGroup: Story = { render: () => <GroupedSelect /> };
export const InDialog: Story = { render: () => <DialogSelect /> };
export const Invalid: Story = { render: () => (
    <ThemeSelect
      empty
      invalid
    />
  ) };
