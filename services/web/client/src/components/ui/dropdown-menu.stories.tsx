import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useTranslations } from "next-intl";

import { Copy, Ellipsis, Link, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

const ACTIONS = [
  { key: "edit", Icon: Pencil },
  { key: "duplicate", Icon: Copy },
  { key: "linkCompanion", Icon: Link },
] as const;

function RowMenu({ open }: { open?: boolean }) {
  const t = useTranslations("storybook");
  return (
    <DropdownMenu defaultOpen={open}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={t("moreActions", { name: t("characterNameValue") })}>
          <Ellipsis />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="w-56">
        <DropdownMenuLabel>{t("characterNameValue")}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {ACTIONS.map(({ key, Icon }) => (
          <DropdownMenuItem
            key={key}
            disabled={key === "linkCompanion"}>
            <Icon aria-hidden="true" />
            {t(key)}
          </DropdownMenuItem>
        ))}
        <DropdownMenuItem variant="destructive">
          <Trash2 aria-hidden="true" />
          {t("delete")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * Actions of a row (« … » button), as in the sidebar: title, separator, icon + label, destructive action last.
 */
const meta = { title: "UI/Overlays/DropdownMenu", tags: ["autodocs"], parameters: { docs: { story: { inline: false, height: "420px" } } } } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = { render: () => <RowMenu /> };
export const Open: Story = { render: () => <RowMenu open /> };
