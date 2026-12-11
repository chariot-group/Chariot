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
import { MenuIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import React from "react";
import { useLanguageSwitcher } from "@/hooks/public/useLanguageSwitcher";
import { posthog } from "@/lib/public/posthog";
import LocaleSelect from "@/components/LocaleSelect";

interface item {
  libelle: string;
  id: string;
}

const navLinkClass =
  "relative inline-block cursor-pointer text-white font-medium bg-transparent border-0 p-0 after:absolute after:-bottom-1 after:left-0 after:h-px after:w-full after:origin-left after:scale-x-0 after:bg-current after:transition-transform after:duration-300 after:ease-out hover:after:scale-x-100 after:content-['']";

export default function Header() {
  const [isSheetOpen, setIsSheetOpen] = useState(false);

  const t = useTranslations("public.header");
  const tCheckout = useTranslations("public.checkout");
  const { locale, switchLocale } = useLanguageSwitcher();
  const signedIn = useSignedInHint();

  // Public pages never load Keycloak: plain links to the app, which asks for the login itself (FR-public-site).
  const accountActions = (onAction?: () => void) =>
    signedIn ? (
      <Button
        asChild
        variant="primary">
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
          variant="secondary">
          <a
            href={loginHref(locale)}
            onClick={() => posthog.capture("login_cta_clicked", { location: "header" })}>
            {t("connection")}
          </a>
        </Button>
        <Button
          asChild
          variant="primary">
          <a
            href={registerHref(locale)}
            onClick={() => posthog.capture("register_cta_clicked", { location: "header" })}>
            {tCheckout("register")}
          </a>
        </Button>
      </React.Fragment>
    );

  const buttons: item[] = [
    { libelle: `${t("features")}`, id: "features" },
    { libelle: `${t("howWorks")}`, id: "how-it-works" },
    { libelle: `${t("packs")}`, id: "packs" },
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
          <SheetContent side="left">
            <SheetHeader>
              <SheetTitle className="sr-only">Menu</SheetTitle>
              <Link href={`/${locale}`}>
                <Image
                  src={LogoTypo}
                  alt="Chariot Logo"
                  width={120}
                  height={40}
                />
              </Link>
            </SheetHeader>
            <nav className="flex flex-col gap-5">
              <ul className="flex flex-col items-center gap-6 py-6">
                {buttons.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      className={`${navLinkClass} text-xl text-center`}
                      onClick={() => {
                        setIsSheetOpen(false);
                        window.setTimeout(() => {
                          scrollToSection(item.id);
                        }, 0);
                      }}>
                      {item.libelle}
                    </button>
                  </li>
                ))}
              </ul>
              <div className="border-t mx-4"></div>
              <div className="flex flex-wrap gap-2 px-4 py-2">
                <LocaleSelect
                  value={locale}
                  onValueChange={switchLocale}
                  ariaLabel={t("languageSwitcher")}
                />
                <div className="flex flex-wrap items-center gap-2">{accountActions(() => setIsSheetOpen(false))}</div>
              </div>
            </nav>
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
