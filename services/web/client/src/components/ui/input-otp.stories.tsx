import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import * as React from "react";
import { useTranslations } from "next-intl";

import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";

function Demo({ initial = "", disabled }: { initial?: string; disabled?: boolean }) {
  const t = useTranslations("storybook");
  const [value, setValue] = React.useState(initial);
  return (
    <InputOTP
      maxLength={6}
      aria-label={t("verificationCode")}
      disabled={disabled}
      value={value}
      onChange={setValue}>
      <InputOTPGroup>
        {[0, 1, 2, 3, 4, 5].map((index) => (
          <InputOTPSlot
            key={index}
            index={index}
          />
        ))}
      </InputOTPGroup>
    </InputOTP>
  );
}

/**
 * One-time code, one box per character (e-mail verification).
 */
const meta = { title: "UI/Forms/InputOTP", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Empty: Story = { render: () => <Demo /> };
export const Filled: Story = { render: () => <Demo initial="123456" /> };
export const Disabled: Story = { render: () => <Demo disabled /> };
