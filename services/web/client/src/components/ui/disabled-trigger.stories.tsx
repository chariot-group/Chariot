import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { DisabledTrigger } from "@/components/ui/disabled-trigger";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

function Explained() {
  const t = useTranslations("storybook");
  return (
    <div className="p-10">
      <Tooltip>
        <TooltipTrigger asChild>
          <DisabledTrigger label={t("shortRest")}>
            <Button
              variant="secondary"
              disabled>
              {t("shortRest")}
            </Button>
          </DisabledTrigger>
        </TooltipTrigger>
        <TooltipContent>{t("shortRestHelp")}</TooltipContent>
      </Tooltip>
    </div>
  );
}

/**
 * Wrapper of a disabled button that has a tooltip: it takes the keyboard focus the button cannot take. Pass
 * `disabled={false}` while the button is enabled so it adds no tab stop.
 */
const meta = { title: "UI/Overlays/DisabledTrigger", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const KeyboardExplanation: Story = { render: () => <Explained /> };
