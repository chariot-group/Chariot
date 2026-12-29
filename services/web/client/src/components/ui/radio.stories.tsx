import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useTranslations } from "next-intl";

import { RADIO_INPUT_CLASS } from "@/components/ui/radio";

function Methods() {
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
            name="method"
            defaultChecked={index === 0}
            className={RADIO_INPUT_CLASS}
          />
          {t(key)}
        </label>
      ))}
    </fieldset>
  );
}

/**
 * Single choice among a few visible options (`RADIO_INPUT_CLASS`, native radio), as in the character builder.
 */
const meta = { title: "UI/Forms/Radio", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Group: Story = { render: () => <Methods /> };
