import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useTranslations } from "next-intl";

import { Copy, Link, Pencil, Trash2 } from "lucide-react";
import { SidebarItemWithActions } from "@/components/layout/Sidebar/shared/SidebarItemWithActions";

function Row() {
  const t = useTranslations("storybook");
  const name = t("characterNameValue");
  return (
    <div className="flex w-64 flex-col gap-2">
      <SidebarItemWithActions
        contextMenuLabel={t("moreActions", { name })}
        className="rounded-[12px] hover:bg-white/10"
        actions={[
          { id: "edit", label: t("edit"), icon: <Pencil />, onSelect: () => undefined },
          { id: "duplicate", label: t("duplicate"), icon: <Copy />, onSelect: () => undefined },
          { id: "link", label: t("linkCompanion"), icon: <Link />, disabled: true, onSelect: () => undefined },
          { id: "delete", label: t("delete"), icon: <Trash2 />, variant: "destructive", onSelect: () => undefined },
        ]}>
        <button
          type="button"
          className="w-full cursor-pointer truncate px-3 py-1.5 text-left text-sm">
          {name}
        </button>
      </SidebarItemWithActions>
      <p className="text-xs text-muted-foreground">{t("rightClick")}</p>
    </div>
  );
}

/**
 * Row actions, with `SidebarItemWithActions`: right-click on desktop, « ⋮ » button on tablet and mobile (narrow
 * the window to see it). Same entries in both. The row is a `button`, so the keyboard menu key works.
 */
const meta = { title: "UI/Overlays/ContextMenu", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const RowActions: Story = { render: () => <Row /> };

/** Phone width: pick another one with the viewport tool of the toolbar. */
export const Mobile: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
  parameters: { docs: { story: { inline: false, height: "360px" } } },
  render: () => <Row />,
};
