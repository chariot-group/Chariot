import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useTranslations } from "next-intl";

import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

function PublicMenu({ open }: { open?: boolean }) {
  const t = useTranslations("storybook");
  return (
    <Sheet defaultOpen={open}>
      <SheetTrigger asChild>
        <Button
          variant="secondary"
          size="icon"
          aria-label={t("openMenu")}>
          <Menu />
        </Button>
      </SheetTrigger>
      <SheetContent
        side="left"
        className="w-72 gap-0 p-0"
        aria-describedby={undefined}>
        <SheetHeader className="px-3 pt-4 pb-2">
          <SheetTitle>{t("menu")}</SheetTitle>
        </SheetHeader>
        <nav className="flex flex-col gap-1 px-3">
          {(["home", "pricing", "contact"] as const).map((key) => (
            <SheetClose
              key={key}
              asChild>
              <Button
                variant="ghost"
                align="start">
                {t(key)}
              </Button>
            </SheetClose>
          ))}
        </nav>
        <div className="mt-auto p-3">
          <SheetClose asChild>
            <Button className="w-full">{t("signIn")}</Button>
          </SheetClose>
        </div>
      </SheetContent>
    </Sheet>
  );
}

/**
 * Side panel. Used for the public site mobile menu and, inside `Sidebar`, for the app mobile sidebar.
 */
const meta = { title: "UI/Overlays/Sheet", tags: ["autodocs"], parameters: { docs: { story: { inline: false, height: "420px" } } } } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = { render: () => <PublicMenu /> };
export const Open: Story = { render: () => <PublicMenu open /> };
