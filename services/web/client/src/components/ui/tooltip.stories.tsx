import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useTranslations } from "next-intl";

import { DeleteIconButton } from "@/components/ui/delete-icon-button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

function IconTooltip({ open }: { open?: boolean }) {
  const t = useTranslations("storybook");
  return (
    <div className="p-10">
      <Tooltip defaultOpen={open}>
        <TooltipTrigger asChild>
          <DeleteIconButton aria-label={t("deleteTooltip")} />
        </TooltipTrigger>
        <TooltipContent>{t("deleteTooltip")}</TooltipContent>
      </Tooltip>
    </div>
  );
}

/**
 * Name of an icon-only control, on hover and keyboard focus. Not available on touch screens: use `InfoTooltip` for information.
 */
const meta = { title: "UI/Overlays/Tooltip", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = { render: () => <IconTooltip /> };
export const Open: Story = { render: () => <IconTooltip open /> };
