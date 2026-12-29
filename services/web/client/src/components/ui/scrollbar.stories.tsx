import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useTranslations } from "next-intl";

import { SCROLLBAR_CLASS } from "@/components/ui/scrollbar";

function Area() {
  const t = useTranslations("storybook");
  return (
    <div
      tabIndex={0}
      role="region"
      aria-label={t("selectionList")}
      className={`h-40 w-64 overflow-y-auto rounded-[13px] bg-card p-3 text-sm ${SCROLLBAR_CLASS}`}>
      {Array.from({ length: 20 }, (_, index) => (
        <p key={index}>{t("scrollLine", { n: index + 1 })}</p>
      ))}
    </div>
  );
}

/**
 * `SCROLLBAR_CLASS`: thin project scrollbar of a vertical scroll area (add it next to `overflow-y-auto`).
 */
const meta = { title: "UI/Display/Scrollbar", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { render: () => <Area /> };
