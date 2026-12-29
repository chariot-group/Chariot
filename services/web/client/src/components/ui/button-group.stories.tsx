import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useTranslations } from "next-intl";

import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ButtonGroup, ButtonGroupSeparator } from "@/components/ui/button-group";

function Split({ disabled }: { disabled?: boolean }) {
  const t = useTranslations("storybook");
  return (
    <ButtonGroup>
      <Button
        variant="secondary"
        disabled={disabled}>
        {t("castSpell")}
      </Button>
      <ButtonGroupSeparator />
      <Button
        variant="secondary"
        className="px-2.5"
        disabled={disabled}
        aria-label={t("moreOptions")}>
        <ChevronDown
          className="size-4"
          aria-hidden="true"
        />
      </Button>
    </ButtonGroup>
  );
}

/**
 * Split button, as for spell casting: main action plus a menu trigger, separated by `ButtonGroupSeparator`.
 */
const meta = { title: "UI/Actions/ButtonGroup", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const SplitButton: Story = { render: () => <Split /> };
export const Disabled: Story = { render: () => <Split disabled /> };
