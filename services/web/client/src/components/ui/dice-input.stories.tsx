import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import * as React from "react";
import { useTranslations } from "next-intl";

import { DiceInput } from "@/components/ui/dice-input";
import { FieldError } from "@/components/ui/field";

const FORMULA = /^\d+d\d+(\+\d+)?$/i;

/** As in the spell form: the formula is checked when leaving the field. */
function Demo({ initial = "", checked }: { initial?: string; checked?: boolean }) {
  const uid = React.useId();
  const t = useTranslations("storybook");
  const [value, setValue] = React.useState(initial);
  const [showError, setShowError] = React.useState(Boolean(checked));
  const invalid = showError && value !== "" && !FORMULA.test(value);
  return (
    <div className="flex max-w-xs flex-col gap-1">
      <label
        htmlFor={`${uid}dice`}
        className="text-xs font-medium text-muted-foreground">
        {t("damageDice")}
      </label>
      <DiceInput
        id={`${uid}dice`}
        value={value}
        onChange={(next) => {
          setValue(next);
          if (FORMULA.test(next)) setShowError(false);
        }}
        onBlur={() => setShowError(true)}
        suggestionsLabel={t("diceSuggestions")}
        placeholder="1d6"
        className="w-full"
        aria-invalid={invalid}
        aria-describedby={invalid ? `${uid}dice-error` : undefined}
      />
      {invalid ? <FieldError id={`${uid}dice-error`}>{t("diceInvalid")}</FieldError> : null}
    </div>
  );
}

/**
 * Dice formula with non-blocking suggestions: type `2d` to see them.
 */
const meta = { title: "UI/Forms/DiceInput", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Placeholder: Story = { render: () => <Demo /> };
export const Filled: Story = { render: () => <Demo initial="2d6+3" /> };
export const Invalid: Story = { render: () => <Demo
      initial="2d"
      checked
    /> };
