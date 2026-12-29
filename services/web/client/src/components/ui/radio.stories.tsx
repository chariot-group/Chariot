import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import * as React from "react";
import { useTranslations } from "next-intl";

import { optionCardStateClass, OPTION_CARD_BASE_CLASS } from "@/components/characterBuilder/fields/optionCardState";
import { RADIO_INPUT_CLASS } from "@/components/ui/radio";
import { cn } from "@/lib/utils";

function Methods() {
  const uid = React.useId();
  const t = useTranslations("storybook");
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-medium">{t("method")}</legend>
      {(["roll", "pointBuy", "manual"] as const).map((key, index) => (
        <label
          key={key}
          className="flex w-fit cursor-pointer items-center gap-2 rounded-[13px] p-1 text-sm has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-ring">
          <input
            type="radio"
            name={`${uid}method`}
            defaultChecked={index === 0}
            className={RADIO_INPUT_CLASS}
          />
          {t(key)}
        </label>
      ))}
    </fieldset>
  );
}

/** Method cards of the character builder: `radiogroup`, the whole card selects. */
function MethodCards() {
  const uid = React.useId();
  const t = useTranslations("storybook");
  const [method, setMethod] = React.useState("roll");
  return (
    <div
      role="radiogroup"
      aria-label={t("method")}
      className="grid max-w-lg grid-cols-1 gap-2 sm:grid-cols-3">
      {(["roll", "pointBuy", "manual"] as const).map((key) => {
        const checked = method === key;
        return (
          <div
            key={key}
            className={cn(OPTION_CARD_BASE_CLASS, "flex items-center gap-2", optionCardStateClass({ checked }))}>
            <input
              id={`${uid}method-${key}`}
              type="radio"
              name={`${uid}method-card`}
              checked={checked}
              onChange={() => setMethod(key)}
              className={RADIO_INPUT_CLASS}
            />
            <label
              htmlFor={`${uid}method-${key}`}
              className="cursor-pointer text-sm font-medium text-white after:absolute after:inset-0 after:rounded-[13px] after:content-['']">
              {t(key)}
            </label>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Single choice among a few visible options: native radio styled with `RADIO_INPUT_CLASS`. Important choices
 * are option cards (character builder). Some older screens still use other radio styles (to be unified).
 */
const meta = { title: "UI/Forms/Radio", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Cards: Story = { render: () => <MethodCards /> };
export const Group: Story = { render: () => <Methods /> };
