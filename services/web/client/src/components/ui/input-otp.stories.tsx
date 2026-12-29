import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import * as React from "react";
import { useTranslations } from "next-intl";

import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot } from "@/components/ui/input-otp";

const SLOT = "size-8 text-xs sm:size-9 sm:text-sm";

/** The app's only use: the 6 character session code of the join dialog, in two groups of three. */
function Demo({ initial = "", disabled }: { initial?: string; disabled?: boolean }) {
  const t = useTranslations("storybook");
  const [value, setValue] = React.useState(initial);
  return (
    <InputOTP
      maxLength={6}
      aria-label={t("sessionCode")}
      disabled={disabled}
      value={value}
      onChange={(next) => setValue(next.toUpperCase())}
      containerClassName="gap-1 sm:gap-2">
      {[0, 3].map((start) => (
        <React.Fragment key={start}>
          {start > 0 && <InputOTPSeparator className="mx-0.5 sm:mx-1" />}
          <InputOTPGroup>
            {[start, start + 1, start + 2].map((index) => (
              <InputOTPSlot
                key={index}
                index={index}
                className={SLOT}
              />
            ))}
          </InputOTPGroup>
        </React.Fragment>
      ))}
    </InputOTP>
  );
}

/**
 * Short code typed one box per character, uppercased: the session code of the join dialog.
 */
const meta = { title: "UI/Forms/InputOTP", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = { render: () => <Demo /> };
export const Filled: Story = { render: () => <Demo initial="AB3K9Z" /> };
export const Disabled: Story = { render: () => <Demo disabled /> };
