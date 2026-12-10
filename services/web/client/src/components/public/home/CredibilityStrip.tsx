"use client";

import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import { TONE_FILL, type PublicTone } from "@/components/public/home/publicTones";

const CREDIBILITY_ITEMS: ReadonlyArray<{ key: "item1" | "item2" | "item3" | "item4"; tone: PublicTone }> = [
  { key: "item1", tone: "blue" },
  { key: "item2", tone: "green" },
  { key: "item3", tone: "pink" },
  { key: "item4", tone: "yellow" },
];

export function CredibilityStrip() {
  const t = useTranslations("public.credibility");

  return (
    <section
      aria-label={t("ariaLabel")}
      data-analytics-section="credibility"
      className="border-y border-white/10 bg-card/80 backdrop-blur-sm">
      <ul className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 py-6 flex flex-wrap justify-center gap-x-6 gap-y-3 md:gap-x-10">
        {CREDIBILITY_ITEMS.map(({ key, tone }, index) => (
          <li
            key={key}
            className={cn(
              "text-xs sm:text-sm text-white/90 flex items-center gap-2 reveal",
              index > 0 && `reveal-d${Math.min(index, 3)}`,
            )}>
            <span
              className={cn("size-2 rounded-full shrink-0", TONE_FILL[tone])}
              aria-hidden="true"
            />
            {t(key)}
          </li>
        ))}
      </ul>
    </section>
  );
}
