import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useTranslations } from "next-intl";

import { Separator } from "@/components/ui/separator";

function Rows() {
  const t = useTranslations("storybook");
  return (
    <div className="max-w-xs text-sm">
      <p className="py-1">{t("group1")}</p>
      <Separator className="my-1" />
      <p className="py-1">{t("group2")}</p>
    </div>
  );
}

/**
 * Thin line between two blocks or rows.
 */
const meta = { title: "UI/Display/Separator", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const BetweenRows: Story = { render: () => <Rows /> };
