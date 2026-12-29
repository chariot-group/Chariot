import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

function Selection({ open }: { open?: boolean }) {
  const t = useTranslations("storybook");
  return (
    <div className="pt-72">
    <Popover defaultOpen={open}>
      <PopoverTrigger asChild>
        <Button variant="secondary">{t("selected", { count: 10 })}</Button>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="start"
        aria-label={t("selectionList")}
        className="w-64 p-1.5">
        <ul
          tabIndex={0}
          className="flex max-h-60 flex-col divide-y divide-border overflow-y-auto">
          {Array.from({ length: 10 }, (_, index) => index % 2 ? ("shield" as const) : ("fireBolt" as const)).map((key, index) => (
            <li
              key={index}
              className="px-2 py-2 text-sm">
              {t(key)}
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
    </div>
  );
}

/**
 * Small floating panel opened on click, e.g. the selection details of the codex dialogs: opens above
 * its trigger, and a long list scrolls inside.
 */
const meta = { title: "UI/Overlays/Popover", tags: ["autodocs"], parameters: { docs: { story: { inline: false, height: "420px" } } } } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = { render: () => <Selection /> };
export const Open: Story = { render: () => <Selection open /> };
