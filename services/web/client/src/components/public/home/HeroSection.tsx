"use client";

import { ArrowDown, ScrollText } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { scrollToSection } from "@/lib/public/global.util";
import { builderHref, registerHref } from "@/lib/public/authLinks";
import { posthog } from "@/lib/public/posthog";
import type { Locale } from "@/i18n/request";
import { PUBLIC_CONTAINER_CLASS } from "@/components/public/layout/publicContainer";
import { cn } from "@/lib/utils";

/**
 * Hero of the public home page: the character sheet and what Chariot adds for the whole table; the builder is the
 * primary action, the free account the secondary one (FR-public-site — Home page, decision 2026-12-10).
 */
export function HeroSection() {
  const t = useTranslations("public.hero");
  const locale = useLocale() as Locale;

  return (
    <section
      id="hero"
      data-analytics-section="hero"
      aria-labelledby="hero-title"
      className="relative min-h-[75vh] sm:min-h-[80vh] flex flex-col pt-28 pb-14 sm:pt-36 sm:pb-16 lg:pt-40 lg:pb-20 bg-background bg-[url('/site/background.svg')] xl:bg-size-[60%] lg:bg-size-[80%] bg-cover bg-center bg-no-repeat">
      <div
        aria-hidden="true"
        className="flex-1"
      />
      <div
        className={cn(
          PUBLIC_CONTAINER_CLASS,
          "hero-content-lift relative z-10 w-full flex flex-col items-center gap-6 lg:gap-8 text-center translate-y-7 sm:translate-y-10 lg:translate-y-14",
        )}>
        <h1
          id="hero-title"
          className="w-full max-w-6xl text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-bold leading-tight text-white text-shadow-sm text-shadow-white hero-animate">
          {t.rich("builderTitle", {
            accent: (chunks) => <span className="whitespace-nowrap text-primary-light text-shadow-none">{chunks}</span>,
          })}
        </h1>
        <p className="text-lg sm:text-xl md:text-2xl font-medium text-white max-w-2xl hero-animate-delay-1">
          {t("builderSubtitle")}
        </p>
        <div className="flex flex-wrap sm:gap-4 gap-3 justify-center hero-animate-delay-2">
          <Button
            asChild
            variant="primary"
            size="lg">
            <a
              href={builderHref(locale)}
              onClick={() => posthog.capture("builder_cta_clicked", { location: "hero" })}>
              <ScrollText aria-hidden="true" />
              {t("builderCta")}
            </a>
          </Button>
          <Button
            asChild
            variant="secondary"
            size="lg">
            <a
              href={registerHref(locale)}
              onClick={() => posthog.capture("register_cta_clicked", { location: "hero" })}>
              {t("accountCta")}
            </a>
          </Button>
        </div>
        <button
          type="button"
          className="inline-flex items-center gap-2 text-sm text-white/80 underline-offset-4 hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white rounded-sm cursor-pointer"
          onClick={() => scrollToSection("features")}>
          <ArrowDown
            className="size-4"
            aria-hidden="true"
          />
          {t("seeApp")}
        </button>
      </div>
      <div
        aria-hidden="true"
        className="flex-1"
      />
    </section>
  );
}
