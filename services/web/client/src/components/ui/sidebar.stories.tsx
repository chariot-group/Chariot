import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import * as React from "react";
import { Copy, Pencil, Trash2, UserPlus } from "lucide-react";
import { useTranslations } from "next-intl";

import { SidebarItemWithActions } from "@/components/layout/Sidebar/shared/SidebarItemWithActions";
import { Button } from "@/components/ui/button";
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

const ROWS = ["characterNameValue", "secondCharacter", "thirdCharacter"] as const;

function AppMenu() {
  const t = useTranslations("storybook");
  const [selected, setSelected] = React.useState<(typeof ROWS)[number]>(ROWS[0]);
  const actions = [
    { id: "edit" as const, label: t("edit"), icon: <Pencil />, onSelect: () => undefined },
    { id: "duplicate" as const, label: t("duplicate"), icon: <Copy />, onSelect: () => undefined },
    { id: "delete" as const, label: t("delete"), icon: <Trash2 />, onSelect: () => undefined, variant: "destructive" as const },
  ];
  return (
    <SidebarProvider>
      <Sidebar className="border-r border-frame text-white sm:bg-transparent">
        <SidebarHeader className="px-3 py-4 text-lg font-semibold sm:bg-transparent">Chariot</SidebarHeader>
        <SidebarContent className="sm:bg-transparent">
          <nav
            aria-label={t("characters")}
            className="flex flex-col gap-3 px-3 py-4">
            <h2 className="text-lg text-white">{t("characters")}</h2>
            <Button
              align="start"
              className="w-full">
              <UserPlus
                aria-hidden="true"
                className="size-5"
              />
              {t("createCharacter")}
            </Button>
            {ROWS.map((key) => (
              <SidebarItemWithActions
                key={key}
                actions={actions}
                contextMenuLabel={t("moreActions", { name: t(key) })}
                menuTitle={t(key)}
                className={cn("rounded-[12px] transition-all duration-150", key === selected ? "bg-white/15" : "hover:bg-white/10")}>
                <button
                  type="button"
                  aria-current={key === selected ? "page" : undefined}
                  onClick={() => setSelected(key)}
                  className={cn(
                    "flex min-w-0 flex-1 cursor-pointer items-center px-3 py-1.5 text-left text-sm",
                    key === selected && "font-bold",
                  )}>
                  <span className="min-w-0 flex-1 truncate">{t(key)}</span>
                </button>
              </SidebarItemWithActions>
            ))}
          </nav>
        </SidebarContent>
        <SidebarFooter className="bg-card sm:bg-transparent">
          <Button variant="secondary">{t("launchSession")}</Button>
        </SidebarFooter>
      </Sidebar>
      <main className="p-4">
        <SidebarTrigger />
      </main>
    </SidebarProvider>
  );
}

/**
 * App side menu: header, scrollable list and footer action. Rows are `SidebarItemWithActions` (selected row
 * in `bg-white/15`, « … » and right-click menus). Below the mobile breakpoint it opens as a `Sheet`.
 */
const meta = {
  title: "UI/Layout/Sidebar",
  tags: ["autodocs"],
  parameters: { docs: { story: { inline: false, height: "520px" } } },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const App: Story = { render: () => <AppMenu /> };
