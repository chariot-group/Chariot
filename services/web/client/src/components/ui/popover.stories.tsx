import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

function Selection({ open }: { open?: boolean }) {
  const t = useTranslations("storybook");
  return (
    <Popover defaultOpen={open}>
      <PopoverTrigger asChild>
        <Button variant="secondary">{t("selected", { count: 2 })}</Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        aria-label={t("selectionList")}
        className="w-64 p-1.5">
        <ul className="flex flex-col divide-y divide-border">
          {(["fireBolt", "shield"] as const).map((key) => (
            <li
              key={key}
              className="px-2 py-2 text-sm">
              {t(key)}
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

/**
 * Small floating panel opened on click, e.g. the selection details of the codex dialogs.
 */
const meta = { title: "UI/Overlays/Popover", tags: ["autodocs"], parameters: { docs: { story: { inline: false, height: "420px" } } } } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = { render: () => <Selection /> };
export const Open: Story = { render: () => <Selection open /> };
