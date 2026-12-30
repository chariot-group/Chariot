import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import * as React from "react";
import { useTranslations } from "next-intl";

import Image from "next/image";
import ShieldIcon from "@public/assets/icons/shield-icon.svg";
import { FieldError } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import { NumberInput } from "@/components/ui/number-input";
import { StoredUnitFeetRangeInput } from "@/components/ui/stored-unit-feet-range-input";
import { StoredUnitNumberInput } from "@/components/ui/stored-unit-number-input";
import { displayDistanceFt, metersToFeet } from "@/utils/unit.utils";

/** Metric profile: distances are stored in feet and shown in meters (`useDistanceUnit`). */
const toDisplay = (feet: number) => displayDistanceFt(feet, "metric");
const toStored = metersToFeet;
const WRAPPER = "flex max-w-[12rem] flex-col gap-2";

function Demo({ state }: { state?: "empty" | "adornments" | "digits" | "disabled" | "invalid" }) {
  const uid = React.useId();
  const t = useTranslations("storybook");
  return (
    <div className={WRAPPER}>
      <Label htmlFor={`${uid}number`}>
        {t(state === "digits" ? "strength" : state === "adornments" ? "armorClass" : "hitPoints")}
      </Label>
      <NumberInput
        id={`${uid}number`}
        defaultValue={state === "empty" ? undefined : 10}
        placeholder={state === "empty" ? "0" : undefined}
        min={state === "digits" ? 3 : 0}
        max={state === "digits" ? 18 : 999}
        digitsOnly={state === "digits"}
        disabled={state === "disabled"}
        aria-invalid={state === "invalid"}
        startAdornment={
          state === "adornments" ? (
            <Image
              src={ShieldIcon}
              alt=""
              aria-hidden="true"
              width={20}
              height={20}
              className="size-5 brightness-0 invert"
            />
          ) : undefined
        }
        aria-describedby={state === "invalid" ? `${uid}number-error` : undefined}
      />
      {state === "invalid" ? <FieldError id={`${uid}number-error`}>{t("required")}</FieldError> : null}
    </div>
  );
}

function UnitDemo() {
  const uid = React.useId();
  const t = useTranslations("storybook");
  const [feet, setFeet] = React.useState<number | string | null>(30);
  return (
    <div className={WRAPPER}>
      <Label htmlFor={`${uid}speed`}>{t("speed")}</Label>
      <StoredUnitNumberInput
        id={`${uid}speed`}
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
  const uid = React.useId();
  const t = useTranslations("storybook");
  const [stored, setStored] = React.useState(text ? t("touch") : "60");
  return (
    <div className={WRAPPER}>
      <Label htmlFor={`${uid}range`}>{t("range")}</Label>
      <StoredUnitFeetRangeInput
        id={`${uid}range`}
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
export const WithIcon: Story = { render: () => <Demo state="adornments" /> };
export const DigitsOnly: Story = { render: () => <Demo state="digits" /> };
export const Disabled: Story = { render: () => <Demo state="disabled" /> };
export const Invalid: Story = { render: () => <Demo state="invalid" /> };
export const UserUnit: Story = { render: () => <UnitDemo /> };
export const Range: Story = { render: () => <RangeDemo /> };
export const RangeFreeText: Story = { render: () => <RangeDemo text /> };
