import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import * as React from "react";
import { useTranslations } from "next-intl";

import { optionCardStateClass, OPTION_CARD_BASE_CLASS } from "@/components/characterBuilder/fields/optionCardState";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const FIELDS = ["hitPoints", "armorClass", "conditions"] as const;

/** A master option and its dependents, as in the initiative tracker visibility dialog. */
function VisibilityList() {
  const uid = React.useId();
  const t = useTranslations("storybook");
  const [visible, setVisible] = React.useState(true);
  const [fields, setFields] = React.useState<Record<string, boolean>>({ hitPoints: true });
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <Checkbox
          id={`${uid}show-row`}
          checked={visible}
          onCheckedChange={(value) => setVisible(value === true)}
        />
        <Label htmlFor={`${uid}show-row`}>{t("showRow")}</Label>
      </div>
      <fieldset
        className="ml-7 flex flex-col gap-2.5"
        disabled={!visible}>
        <legend className="mb-1 text-xs font-semibold uppercase tracking-wide text-white/55">
          {t("visibleFields")}
        </legend>
        {FIELDS.map((key) => (
          <div
            key={key}
            className="flex items-center gap-3">
            <Checkbox
              id={`${uid}${key}`}
              checked={Boolean(fields[key])}
              disabled={!visible}
              onCheckedChange={(value) => setFields((current) => ({ ...current, [key]: value === true }))}
            />
            <Label htmlFor={`${uid}${key}`}>{t(key)}</Label>
          </div>
        ))}
      </fieldset>
    </div>
  );
}

/** Option cards of the character builder: the whole card toggles the box. */
function Cards() {
  const uid = React.useId();
  const t = useTranslations("storybook");
  const [chosen, setChosen] = React.useState<string[]>(["abjuration"]);
  return (
    <div className="grid max-w-md gap-2 sm:grid-cols-2">
      {(["abjuration", "divination", "evocation"] as const).map((key) => {
        const checked = chosen.includes(key);
        return (
          <div
            key={key}
            className={cn(OPTION_CARD_BASE_CLASS, "flex items-center gap-3", optionCardStateClass({ checked }))}>
            <Checkbox
              id={`${uid}card-${key}`}
              checked={checked}
              onCheckedChange={(value) =>
                setChosen(value === true ? [...chosen, key] : chosen.filter((other) => other !== key))
              }
            />
            <label
              htmlFor={`${uid}card-${key}`}
              className="min-w-0 flex-1 cursor-pointer text-sm font-medium text-white after:absolute after:inset-0 after:rounded-[13px] after:content-['']">
              {t(key)}
            </label>
          </div>
        );
      })}
    </div>
  );
}

function Single({ checked, disabled }: { checked: boolean | "indeterminate"; disabled?: boolean }) {
  const uid = React.useId();
  const t = useTranslations("storybook");
  return (
    <div className="flex items-center gap-3">
      <Checkbox
        id={`${uid}single`}
        checked={checked}
        disabled={disabled}
      />
      <Label htmlFor={`${uid}single`}>{t("selectAll")}</Label>
    </div>
  );
}

/**
 * Multiple selection. Default box size (`size-4`) with a clickable `Label`; dependent options go in a
 * `fieldset` disabled with their parent; builder choices are option cards (`optionCardStateClass`).
 * For an immediate on/off setting use `Switch`.
 */
const meta = { title: "UI/Forms/Checkbox", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const OptionList: Story = { render: () => <VisibilityList /> };
export const OptionCards: Story = { render: () => <Cards /> };
export const Indeterminate: Story = { render: () => <Single checked="indeterminate" /> };
export const Disabled: Story = {
  render: () => (
    <Single
      checked
      disabled
    />
  ),
};
