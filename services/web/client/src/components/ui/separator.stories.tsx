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

/** Two ways to do the same thing, as in the character creation dialog. */
function Alternative() {
  const t = useTranslations("storybook");
  return (
    <div className="flex max-w-xs items-center gap-3">
      <Separator className="flex-1" />
      <span className="shrink-0 text-xs font-medium uppercase tracking-wide text-muted-foreground">{t("or")}</span>
      <Separator className="flex-1" />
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
export const Or: Story = { render: () => <Alternative /> };
