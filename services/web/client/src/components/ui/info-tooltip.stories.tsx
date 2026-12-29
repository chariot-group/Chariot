import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { InfoTooltip } from "@/components/ui/info-tooltip";

function ShortRest() {
  const t = useTranslations("storybook");
  return (
    <div className="p-10">
      <InfoTooltip content={t("shortRestHelp")}>
        <span className="inline-flex cursor-not-allowed">
          <Button
            variant="secondary"
            disabled>
            {t("shortRest")}
          </Button>
        </span>
      </InfoTooltip>
    </div>
  );
}

/**
 * Explanation of a control: tooltip on hover devices, « ? » button and popover on touch devices.
 */
const meta = { title: "UI/Overlays/InfoTooltip", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const DisabledButtonExplanation: Story = { render: () => <ShortRest /> };
