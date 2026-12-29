import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useTranslations } from "next-intl";

import { Badge } from "@/components/ui/badge";

function Demo() {
  const t = useTranslations("storybook");
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Badge>{t("gameMaster")}</Badge>
      <Badge variant="secondary">{t("player")}</Badge>
      <Badge variant="outline">{t("recommended")}</Badge>
    </div>
  );
}

/**
 * Short, non-interactive label. The app uses three variants: `default` and `secondary` (session lobby roles), `outline` (recommended option).
 */
const meta = { title: "UI/Display/Badge", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const InTheApp: Story = { render: () => <Demo /> };
