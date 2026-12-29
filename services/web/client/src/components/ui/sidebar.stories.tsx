import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import * as React from "react";
import { BookOpen, ChevronDown, Copy, Trash2, User, UserPlus } from "lucide-react";
import { useTranslations } from "next-intl";

import { SidebarCharacterKindBadge } from "@/components/layout/Sidebar/shared/SidebarCharacterKindBadge";
import { SidebarItemWithActions } from "@/components/layout/Sidebar/shared/SidebarItemWithActions";
import { Button, buttonVariants } from "@/components/ui/button";
import { Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarProvider, SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

type Row = { id: number; name: string; npc: boolean };

/** Opens the phone drawer on load, so the mobile story shows the menu itself. */
function OpenDrawer() {
  const { setOpenMobile } = useSidebar();
  React.useEffect(() => setOpenMobile(true), [setOpenMobile]);
  return null;
}

function AppMenu({ initialSpace = "player", drawerOpen }: { initialSpace?: "player" | "gm"; drawerOpen?: boolean }) {
  const t = useTranslations("storybook");
  const [space, setSpace] = React.useState(initialSpace);
  const [rows, setRows] = React.useState<Row[]>(() => [
    { id: 1, name: t("characterNameValue"), npc: false },
    { id: 2, name: t("secondCharacter"), npc: false },
    { id: 3, name: t("thirdCharacter"), npc: true },
  ]);
  const [selected, setSelected] = React.useState(1);
  const nextId = () => Math.max(0, ...rows.map((row) => row.id)) + 1;
  const isGm = space === "gm";

  return (
    <SidebarProvider>
      {drawerOpen && <OpenDrawer />}
      <Sidebar className="border-r border-frame text-white sm:bg-transparent">
        <SidebarHeader className="sm:bg-transparent">
          {/* Space selector: segmented buttons, active = `primary`, inactive = `secondary`. */}
          <div
            className="flex gap-2"
            role="group"
            aria-label={t("spaces")}>
            <button
              type="button"
              aria-pressed={!isGm}
              onClick={() => setSpace("player")}
              className={cn(buttonVariants({ variant: isGm ? "secondary" : "primary" }), "min-w-0 flex-1")}>
              <User aria-hidden="true" />
              <span className="truncate">{t("playerSpace")}</span>
            </button>
            <button
              type="button"
              aria-pressed={isGm}
              onClick={() => setSpace("gm")}
              className={cn(buttonVariants({ variant: isGm ? "primary" : "secondary" }), "min-w-0 flex-1")}>
              <BookOpen aria-hidden="true" />
              <span className="truncate">{t("gmSpace")}</span>
              <ChevronDown
                className="ml-auto size-3"
                aria-hidden="true"
              />
            </button>
          </div>
        </SidebarHeader>
        <SidebarContent className="sm:bg-transparent">
          <nav
            aria-label={t("characters")}
            className="flex flex-col gap-3 px-3 py-4">
            <h2 className="text-lg text-white">{t("characters")}</h2>
            <Button
              variant="primary"
              align="start"
              className="w-full"
              onClick={() => setRows([...rows, { id: nextId(), name: t("newCharacter"), npc: false }])}>
              <UserPlus
                aria-hidden="true"
                className="size-5"
              />
              {t("createCharacter")}
            </Button>
            {rows.map((row) => (
              <SidebarItemWithActions
                key={row.id}
                contextMenuLabel={t("moreActions", { name: row.name })}
                className={cn(
                  "rounded-[12px] transition-all duration-150",
                  row.id === selected ? "bg-white/15 text-white" : "hover:bg-white/10",
                )}
                actions={[
                  {
                    id: "duplicate",
                    label: t("duplicate"),
                    icon: <Copy />,
                    onSelect: () => setRows([...rows, { ...row, id: nextId() }]),
                  },
                  {
                    id: "delete",
                    label: t("delete"),
                    icon: <Trash2 />,
                    variant: "destructive",
                    onSelect: () => setRows(rows.filter((other) => other.id !== row.id)),
                  },
                ]}>
                <button
                  type="button"
                  aria-current={row.id === selected ? "page" : undefined}
                  onClick={() => setSelected(row.id)}
                  className={cn(
                    "flex min-w-0 flex-1 cursor-pointer items-center gap-2 px-3 py-1.5 text-left text-sm",
                    row.id === selected && "font-bold",
                  )}>
                  <span className="min-w-0 flex-1 truncate">{row.name}</span>
                  {row.npc && (
                    <SidebarCharacterKindBadge
                      label={t("npc")}
                      selected={row.id === selected}
                    />
                  )}
                </button>
              </SidebarItemWithActions>
            ))}
          </nav>
        </SidebarContent>
        <SidebarFooter className="bg-card sm:bg-transparent">
          {/* Session action: `accent`, size `lg`, tone by context (yellow: GM launches, green: player joins). */}
          <Button
            tone={isGm ? "yellow" : "green"}
            size="lg"
            className="w-full">
            <span className="truncate">{t(isGm ? "launchSession" : "joinSession")}</span>
          </Button>
        </SidebarFooter>
      </Sidebar>
      <main className="p-4">
        <SidebarTrigger />
      </main>
    </SidebarProvider>
  );
}

/**
 * App side menu: space selector in the header, list with its create button (`primary`), session action in the
 * footer. Rows are `SidebarItemWithActions` (selected row in `bg-white/15`, « … » and right-click menus, NPC
 * badge). Below the mobile breakpoint it opens as a `Sheet`. Avatars, GM groups and archives are not shown here.
 */
const meta = {
  title: "UI/Layout/Sidebar",
  tags: ["autodocs"],
  parameters: { docs: { story: { inline: false, height: "520px" } } },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const PlayerSpace: Story = { render: () => <AppMenu /> };
export const GmSpace: Story = { render: () => <AppMenu initialSpace="gm" /> };

/** Phone width: pick another one with the viewport tool of the toolbar. */
export const Mobile: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
  parameters: { docs: { story: { inline: false, height: "640px" } } },
  render: () => <AppMenu drawerOpen />,
};
