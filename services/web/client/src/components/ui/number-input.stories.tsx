import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import * as React from "react";
import { useTranslations } from "next-intl";

import { Heart } from "lucide-react";
import { Label } from "@/components/ui/label";
import { NumberInput } from "@/components/ui/number-input";
import { StoredUnitFeetRangeInput } from "@/components/ui/stored-unit-feet-range-input";
import { StoredUnitNumberInput } from "@/components/ui/stored-unit-number-input";

const toDisplay = (feet: number) => feet * 0.3;
const toStored = (meters: number) => meters / 0.3;
const WRAPPER = "flex max-w-[12rem] flex-col gap-2";

function Demo({ state }: { state?: "empty" | "adornments" | "digits" | "disabled" | "invalid" }) {
  const t = useTranslations("storybook");
  return (
    <div className={WRAPPER}>
      <Label htmlFor="number">{t(state === "digits" ? "strength" : "hitPoints")}</Label>
      <NumberInput
        id="number"
        defaultValue={state === "empty" ? undefined : 10}
        placeholder={state === "empty" ? "0" : undefined}
        min={state === "digits" ? 3 : 0}
        max={state === "digits" ? 18 : 999}
        digitsOnly={state === "digits"}
        disabled={state === "disabled"}
        aria-invalid={state === "invalid"}
        startAdornment={
          state === "adornments" ? (
            <Heart
              className="size-4"
              aria-hidden="true"
            />
          ) : undefined
        }
        endAdornment={state === "adornments" ? t("hpUnit") : undefined}
      />
    </div>
  );
}

function UnitDemo() {
  const t = useTranslations("storybook");
  const [feet, setFeet] = React.useState<number | string | null>(30);
  return (
    <div className={WRAPPER}>
      <Label htmlFor="speed">{t("speed")}</Label>
      <StoredUnitNumberInput
        id="speed"
        storedValue={feet}
        onStoredChange={setFeet}
        toStored={toStored}
        toDisplay={toDisplay}
        endAdornment="m"
      />
    </div>
  );
}

function RangeDemo({ text }: { text?: boolean }) {
  const t = useTranslations("storybook");
  const [stored, setStored] = React.useState(text ? t("touch") : "60");
  return (
    <div className={WRAPPER}>
      <Label htmlFor="range">{t("range")}</Label>
      <StoredUnitFeetRangeInput
        id="range"
        storedValue={stored}
        onStoredChange={setStored}
        toStored={toStored}
        toDisplay={toDisplay}
        unitLabel="m"
      />
    </div>
  );
}

/**
 * The numeric field of the app (`<Input type="number">` renders it). Variants: `StoredUnitNumberInput` shows the user's unit and stores feet; `StoredUnitFeetRangeInput` also accepts free text (spell or attack range).
 */
const meta = { title: "UI/Forms/NumberInput", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { render: () => <Demo /> };
export const Placeholder: Story = { render: () => <Demo state="empty" /> };
export const WithIconAndUnit: Story = { render: () => <Demo state="adornments" /> };
export const DigitsOnly: Story = { render: () => <Demo state="digits" /> };
export const Disabled: Story = { render: () => <Demo state="disabled" /> };
export const Invalid: Story = { render: () => <Demo state="invalid" /> };
export const UserUnit: Story = { render: () => <UnitDemo /> };
export const Range: Story = { render: () => <RangeDemo /> };
export const RangeFreeText: Story = { render: () => <RangeDemo text /> };
