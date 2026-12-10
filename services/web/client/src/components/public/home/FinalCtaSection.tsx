"use client";

import { ScrollText } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { builderHref, registerHref } from "@/lib/public/authLinks";
import { posthog } from "@/lib/public/posthog";
import type { Locale } from "@/i18n/request";

/** Final call to action: the builder first, the account second (FR-public-site — Home page). */
export function FinalCtaSection() {
  const t = useTranslations("public.finalCta");
  const locale = useLocale() as Locale;

  return (
    <section
      aria-labelledby="final-cta-title"
      data-analytics-section="final-cta"
      className="py-12 md:py-20 bg-linear-to-t from-background via-background/80 to-transparent">
      <div className="max-w-3xl mx-auto px-4 flex flex-col gap-4 items-center text-center">
        <h2
          id="final-cta-title"
          className="md:text-5xl text-2xl font-bold reveal">
          {t("builderTitle")}
        </h2>
        <p className="text-sm md:text-base text-white/70 reveal reveal-d1 max-w-xl">{t("builderDescription")}</p>
        <div className="flex flex-wrap md:gap-4 gap-2 justify-center reveal reveal-d2">
          <Button
            asChild
            variant="primary"
            size="lg">
            <a
              href={builderHref(locale)}
              onClick={() => posthog.capture("builder_cta_clicked", { location: "finalCta" })}>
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
              onClick={() => posthog.capture("register_cta_clicked", { location: "finalCta" })}>
              {t("registration")}
            </a>
          </Button>
        </div>
      </div>
    </section>
  );
}
