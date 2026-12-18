"use client";

import { contactEmail } from "@/constants/publicSite";
import Link from "next/link";
import { Send } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { PUBLIC_SECTION_SURFACE_CLASS, PublicCard } from "@/components/public/PublicCard";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { cn } from "@/lib/utils";
import { posthog } from "@/lib/public/posthog";
import { SectionAccent } from "@/components/public/home/publicTones";
import { HOME_FAQ_ITEMS } from "@/content/public/homeFaq";
import { PUBLIC_CONTAINER_CLASS } from "@/components/public/layout/publicContainer";

/** Section tone (green), carried by the open question's chevron and bar and by the contact icon (design.md §2.5). */
const FAQ_TONE_TEXT = "text-green";

/** Short bar on the left of the open question, in the section tone; hidden while closed. */
const FAQ_ITEM_CLASS =
  "relative border-b pl-4 before:absolute before:left-0 before:top-4 before:h-5 before:w-1 before:rounded-full before:bg-transparent before:transition-colors data-[state=open]:before:bg-green";

/** Chevron of the open question in the section tone. */
const FAQ_TRIGGER_CLASS = "[&[data-state=open]>svg]:text-green";

export function FaqSection() {
  const t = useTranslations("public.faq");
  const [openItems, setOpenItems] = useState<string[]>([]);

  const handleAccordionChange = (values: string[]) => {
    const newlyOpened = values.filter((value) => !openItems.includes(value));
    newlyOpened.forEach((question) => {
      posthog.capture("faq_item_expanded", { question });
    });
    setOpenItems(values);
  };

  return (
    <section
      id="faq"
      data-analytics-section="faq"
      aria-labelledby="faq-title"
      className={cn("py-12 md:py-16 lg:py-20", PUBLIC_SECTION_SURFACE_CLASS.card)}>
      <div className={cn(PUBLIC_CONTAINER_CLASS, "flex flex-col gap-8 md:gap-10")}>
        <div className="reveal">
          <h2
            id="faq-title"
            className="md:text-4xl text-xl font-bold">
            {t("title")}
          </h2>
          <SectionAccent
            tone="green"
            className="mt-3"
          />
        </div>

        <div className="flex flex-col gap-10 lg:grid lg:grid-cols-3 w-full items-center reveal reveal-d1">
          <Accordion
            type="multiple"
            value={openItems}
            onValueChange={handleAccordionChange}
            className="w-full lg:col-span-2">
            {HOME_FAQ_ITEMS.map(({ question, answer }) => (
              <AccordionItem
                key={question}
                value={question}
                className={FAQ_ITEM_CLASS}>
                <AccordionTrigger className={FAQ_TRIGGER_CLASS}>{t(question)}</AccordionTrigger>
                <AccordionContent>{t(answer)}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>

          <PublicCard
            surface="card"
            className="h-fit w-full p-6">
            <div className="flex flex-col items-start gap-4">
              <div className="flex flex-col gap-3">
                <h3 className="md:text-2xl text-xl font-semibold">{t("contactTitle")}</h3>
                <p className="md:text-sm text-xs text-muted-foreground">{t("contactDescription")}</p>
              </div>
              <Link
                href={`mailto:${contactEmail}`}
                className="md:text-sm text-xs flex items-center gap-2 hover:underline underline-offset-3">
                <Send
                  size={15}
                  aria-hidden="true"
                  className={FAQ_TONE_TEXT}
                />
                {t("contactCta")}
              </Link>
            </div>
          </PublicCard>
        </div>
      </div>
    </section>
  );
}
