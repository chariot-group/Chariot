import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import * as React from "react";
import { useTranslations } from "next-intl";

import { DiceInput } from "@/components/ui/dice-input";
import { Label } from "@/components/ui/label";

function Demo({ initial = "", invalid }: { initial?: string; invalid?: boolean }) {
  const t = useTranslations("storybook");
  const [value, setValue] = React.useState(initial);
  return (
    <div className="flex max-w-xs flex-col gap-2">
      <Label htmlFor="dice">{t("damageDice")}</Label>
      <DiceInput
        id="dice"
        value={value}
        onChange={setValue}
        suggestionsLabel={t("diceSuggestions")}
        placeholder="1d8+3"
        aria-invalid={invalid}
      />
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
export const Invalid: Story = { render: () => <Demo invalid /> };
