"use client";

import { contactEmail } from "@/constants/publicSite";
import Link from "next/link";
import { Send } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { posthog } from "@/lib/public/posthog";
import { SectionAccent } from "@/components/public/home/publicTones";

const FAQ_ITEMS = [
  { question: "q1", answer: "a1" },
  { question: "q2", answer: "a2" },
  { question: "q3", answer: "a3" },
  { question: "q4", answer: "a4" },
  { question: "q5", answer: "a5" },
  { question: "q6", answer: "a6" },
  { question: "q7", answer: "a7" },
  { question: "q8", answer: "a8" },
] as const;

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
      className="py-12 md:py-16 lg:py-20 bg-card/50 border-y border-white/5">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 md:px-8 flex flex-col gap-8 md:gap-10">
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
            {FAQ_ITEMS.map(({ question, answer }) => (
              <AccordionItem
                key={question}
                value={question}
                className="border-b px-4">
                <AccordionTrigger>{t(question)}</AccordionTrigger>
                <AccordionContent>{t(answer)}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>

          <Card className="h-fit w-full rounded-[15px] p-6">
            <div className="flex flex-col items-center text-center gap-4">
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
                />
                {t("contactCta")}
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
}
