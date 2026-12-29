import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useTranslations } from "next-intl";

import { Copy, Link, Pencil, Trash2 } from "lucide-react";
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuLabel, ContextMenuSeparator, ContextMenuTrigger } from "@/components/ui/context-menu";

const ACTIONS = [
  { key: "edit", Icon: Pencil },
  { key: "duplicate", Icon: Copy },
  { key: "linkCompanion", Icon: Link },
] as const;

function RowContextMenu() {
  const t = useTranslations("storybook");
  return (
    <ContextMenu>
      <ContextMenuTrigger className="flex w-64 items-center justify-between rounded-[13px] bg-card px-3 py-2 text-sm">
        <span>{t("characterNameValue")}</span>
        <span className="text-xs text-muted-foreground">{t("rightClick")}</span>
      </ContextMenuTrigger>
      <ContextMenuContent className="w-56">
        <ContextMenuLabel>{t("characterNameValue")}</ContextMenuLabel>
        <ContextMenuSeparator />
        {ACTIONS.map(({ key, Icon }) => (
          <ContextMenuItem key={key}>
            <Icon aria-hidden="true" />
            {t(key)}
          </ContextMenuItem>
        ))}
        <ContextMenuItem variant="destructive">
          <Trash2 aria-hidden="true" />
          {t("delete")}
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}

/**
 * Right-click (or long press) version of a row menu: same entries as the « … » `DropdownMenu`.
 */
const meta = { title: "UI/Overlays/ContextMenu", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { render: () => <RowContextMenu /> };
