import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useTranslations } from "next-intl";

import { Copy, Link, MoreVertical, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

const ACTIONS = [
  { key: "edit", Icon: Pencil },
  { key: "duplicate", Icon: Copy },
  { key: "linkCompanion", Icon: Link },
] as const;

function RowMenu({ open, title }: { open?: boolean; title?: boolean }) {
  const t = useTranslations("storybook");
  return (
    <DropdownMenu defaultOpen={open}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={t("moreActions", { name: t("characterNameValue") })}>
          <MoreVertical />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={4}
        className="z-[100] w-56">
        {title && (
          <>
            <DropdownMenuLabel className="text-sm font-bold break-words text-pretty text-white">{t("group1")}</DropdownMenuLabel>
            <DropdownMenuSeparator />
          </>
        )}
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
 * Actions of a row behind its « ⋮ » button: icon + label, menu aligned to the end, destructive action last.
 * A title only where the row name may be cut (sidebar groups). For sidebar rows use `SidebarItemWithActions`
 * (see ContextMenu).
 */
const meta = { title: "UI/Overlays/DropdownMenu", tags: ["autodocs"], parameters: { docs: { story: { inline: false, height: "420px" } } } } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = { render: () => <RowMenu /> };
export const WithTitle: Story = { render: () => <RowMenu open title /> };
export const Open: Story = { render: () => <RowMenu open /> };
