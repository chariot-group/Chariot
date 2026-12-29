import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useTranslations } from "next-intl";

import { TruncatedText } from "@/components/ui/truncated-text";

function Name({ lines, short }: { lines?: 1 | 2; short?: boolean }) {
  const t = useTranslations("storybook");
  return (
    <div className="w-56">
      <TruncatedText
        text={t(short ? "characterNameValue" : "longName")}
        lines={lines}
        className="block text-sm"
      />
    </div>
  );
}

/**
 * One or two lines cut with an ellipsis; the full text shows in a tooltip only when actually cut (`docs/design.md` §6.4).
 */
const meta = { title: "UI/Display/TruncatedText", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Fits: Story = { render: () => <Name short /> };
export const OneLine: Story = { render: () => <Name /> };
export const TwoLines: Story = { render: () => <Name lines={2} /> };
