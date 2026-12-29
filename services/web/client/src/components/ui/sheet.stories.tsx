import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useTranslations } from "next-intl";

import Image from "next/image";
import { House, Mail, Menu, Tag } from "lucide-react";
import LogoTypo from "@public/site/logo_typo.svg";
import { MobileMenuNav } from "@/components/public/layout/Header";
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
          <SheetTitle className="sr-only">{t("menu")}</SheetTitle>
          <Image
            src={LogoTypo}
            alt="Chariot"
            width={120}
            height={40}
          />
        </SheetHeader>
        <MobileMenuNav
          label={t("menu")}
          items={[
            { id: "home", libelle: t("home"), icon: House },
            { id: "pricing", libelle: t("pricing"), icon: Tag },
            { id: "contact", libelle: t("contact"), icon: Mail },
          ]}
          onSelect={() => undefined}>
          <SheetClose asChild>
            <Button
              variant="primary"
              className="w-full">
              {t("signIn")}
            </Button>
          </SheetClose>
        </MobileMenuNav>
      </SheetContent>
    </Sheet>
  );
}

/**
 * Side panel. Used for the public site mobile menu (below) and, inside `Sidebar`, for the app mobile sidebar:
 * hidden title, logo, `menuItemClassName` rows, footer on `bg-card`.
 */
const meta = { title: "UI/Overlays/Sheet", tags: ["autodocs"], parameters: { docs: { story: { inline: false, height: "420px" } } } } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = { render: () => <PublicMenu /> };
export const Open: Story = { render: () => <PublicMenu open /> };
