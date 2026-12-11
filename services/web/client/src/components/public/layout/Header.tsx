"use client";

import { Button } from "@/components/ui/button";
import Image from "next/image";

import LogoTypo from "@public/site/logo_typo.svg";
import Link from "next/link";
import { scrollToSection } from "@/lib/public/global.util";
import { appHomeHref, loginHref, registerHref } from "@/lib/public/authLinks";
import { useSignedInHint } from "@/hooks/public/useSignedInHint";
import type { Locale } from "@/i18n/request";
import { useState } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Coins, LayoutGrid, MenuIcon, Tag, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import React from "react";
import { useLanguageSwitcher } from "@/hooks/public/useLanguageSwitcher";
import { posthog } from "@/lib/public/posthog";
import LocaleSelect from "@/components/LocaleSelect";
import { menuItemClassName, menuItemIconClassName } from "@/components/ui/menu-styles";
import { cn } from "@/lib/utils";

export interface HeaderNavItem {
  libelle: string;
  id: string;
  /** Leading icon of the row in the mobile menu. */
  icon: LucideIcon;
}

const navLinkClass =
  "relative inline-block cursor-pointer text-white font-medium bg-transparent border-0 p-0 after:absolute after:-bottom-1 after:left-0 after:h-px after:w-full after:origin-left after:scale-x-0 after:bg-current after:transition-transform after:duration-300 after:ease-out hover:after:scale-x-100 after:content-['']";

/**
 * Body of the mobile menu, laid out like the app mobile sidebar: section links as Chariot menu rows, then a footer
 * pinned at the bottom (`children`: language select and account actions, full width).
 * @see FR-public-site — Mobile menu
 */
export function MobileMenuNav({
  label,
  items,
  onSelect,
  children,
}: {
  label: string;
  items: HeaderNavItem[];
  onSelect: (id: string) => void;
  children: React.ReactNode;
}) {
  return (
    <nav
      aria-label={label}
      className="flex min-h-0 flex-1 flex-col">
      <ul className="flex flex-col gap-1 px-3 py-2">
        {items.map((entry) => (
          <li key={entry.id}>
            <button
              type="button"
              // The drawer focuses its first row on open: highlight it for keyboard focus only, so it never looks selected.
              className={cn(
                menuItemClassName,
                menuItemIconClassName,
                "py-2.5 focus:bg-transparent hover:bg-white/10 focus-visible:bg-white/10",
              )}
              onClick={() => onSelect(entry.id)}>
              <entry.icon aria-hidden="true" />
              {entry.libelle}
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-auto flex flex-col gap-2 bg-card p-3">{children}</div>
    </nav>
  );
}

export default function Header() {
  const [isSheetOpen, setIsSheetOpen] = useState(false);

  const t = useTranslations("public.header");
  const tCheckout = useTranslations("public.checkout");
  const { locale, switchLocale } = useLanguageSwitcher();
  const signedIn = useSignedInHint();

  // Public pages never load Keycloak: plain links to the app, which asks for the login itself (FR-public-site).
  const accountActions = (onAction?: () => void, buttonClassName?: string) =>
    signedIn ? (
      <Button
        asChild
        variant="primary"
        className={buttonClassName}>
        <a
          href={appHomeHref(locale)}
          onClick={() => {
            posthog.capture("open_app_clicked", { location: "header" });
            onAction?.();
          }}>
          {t("openApp")}
        </a>
      </Button>
    ) : (
      <React.Fragment>
        <Button
          asChild
          variant="secondary"
          className={buttonClassName}>
          <a
            href={loginHref(locale)}
            onClick={() => posthog.capture("login_cta_clicked", { location: "header" })}>
            {t("connection")}
          </a>
        </Button>
        <Button
          asChild
          variant="primary"
          className={buttonClassName}>
          <a
            href={registerHref(locale)}
            onClick={() => posthog.capture("register_cta_clicked", { location: "header" })}>
            {tCheckout("register")}
          </a>
        </Button>
      </React.Fragment>
    );

  const buttons: HeaderNavItem[] = [
    { libelle: t("features"), id: "features", icon: LayoutGrid },
    { libelle: t("howWorks"), id: "how-it-works", icon: Coins },
    { libelle: t("packs"), id: "packs", icon: Tag },
  ];

  return (
    <header
      id="site-header"
      className="xl:px-15 px-10 py-4 flex items-center justify-between xl:grid xl:grid-cols-3 fixed top-0 left-0 right-0 z-50 bg-linear-to-b from-background to-transparent">
      <div className="flex items-center gap-15 xl:justify-self-start">
        <Sheet
          open={isSheetOpen}
          onOpenChange={setIsSheetOpen}>
          <SheetTrigger
            asChild
            className="xl:hidden">
            <Button
              variant="secondary"
              size="icon"
              aria-label={t("openMenu")}>
              <MenuIcon />
            </Button>
          </SheetTrigger>
          {/* Laid out like the app mobile sidebar: logo, menu rows, footer pinned at the bottom (FR-public-site). */}
          <SheetContent
            side="left"
            className="w-72 gap-0 p-0">
            <SheetHeader className="px-3 pt-4 pb-2">
              <SheetTitle className="sr-only">{t("menu")}</SheetTitle>
              <Link
                href={`/${locale}`}
                className="self-start rounded-[10px] px-2 py-1 focus-visible:outline-2 focus-visible:outline-white"
                onClick={() => setIsSheetOpen(false)}>
                <Image
                  src={LogoTypo}
                  alt="Chariot Logo"
                  width={120}
                  height={40}
                />
              </Link>
            </SheetHeader>
            <MobileMenuNav
              label={t("menu")}
              items={buttons}
              onSelect={(id) => {
                setIsSheetOpen(false);
                window.setTimeout(() => {
                  scrollToSection(id);
                }, 0);
              }}>
              <LocaleSelect
                value={locale}
                onValueChange={switchLocale}
                ariaLabel={t("languageSwitcher")}
                className="w-full"
              />
              {accountActions(() => setIsSheetOpen(false), "w-full")}
            </MobileMenuNav>
          </SheetContent>
        </Sheet>
        <Link
          href={`/${locale}`}
          className="flex">
          <Image
            src={LogoTypo}
            alt="Chariot Logo"
            width={120}
            height={40}
          />
        </Link>
      </div>
      <nav className="hidden xl:flex xl:justify-self-center">
        <ul className="flex items-center gap-6">
          {buttons.map((button) => (
            <li key={button.id}>
              <button
                type="button"
                className={`${navLinkClass} text-base`}
                onClick={() => scrollToSection(button.id)}>
                {button.libelle}
              </button>
            </li>
          ))}
        </ul>
      </nav>
      <div className="hidden items-center xl:flex gap-5 xl:justify-self-end">
        <LocaleSelect
          value={locale}
          onValueChange={switchLocale}
          ariaLabel={t("languageSwitcher")}
        />
        <div className="flex items-center gap-2">{accountActions()}</div>
      </div>
    </header>
  );
}
