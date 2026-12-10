"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { scrollToSection } from "@/lib/public/global.util";
import Token from "@public/assets/token.svg";

function WheelIcon({ className }: { className?: string }) {
  return (
    <Image
      src={Token}
      className={cn("inline-block align-[-0.15em] h-[1.1em] w-[1.1em]", className)}
      alt=""
      width={16}
      height={16}
      aria-hidden="true"
    />
  );
}

function PacksTextLink({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <button
      type="button"
      onClick={() => scrollToSection("packs")}
      className={cn(
        "underline underline-offset-2 decoration-white/40 text-inherit bg-transparent border-0 p-0 cursor-pointer font-inherit inline",
        className,
      )}>
      {children}
    </button>
  );
}

function StepDetails({ children }: { children: React.ReactNode }) {
  return (
    <div className="w-full pt-5 md:pt-6 mt-1 border-t border-white/10">
      <ul className="flex flex-col gap-2.5 md:gap-3 text-left text-sm md:text-base text-white/60">{children}</ul>
    </div>
  );
}

function DetailBullet({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex gap-2">
      <span
        className="shrink-0"
        aria-hidden="true">
        •
      </span>
      <span>{children}</span>
    </li>
  );
}

function StepCard({
  stepKey,
  stepNumber,
  showFreeBadge = false,
  detailKeys = [],
  grouped = false,
}: {
  stepKey: "step1" | "step2" | "step3";
  stepNumber: number;
  showFreeBadge?: boolean;
  detailKeys?: readonly string[];
  grouped?: boolean;
}) {
  const t = useTranslations("public.howWorks");

  const renderDetail = (key: string) => {
    if (stepKey === "step2" && key === "bullet1") {
      return (
        <DetailBullet key={key}>
          {t("step2.bullet1Before")} {t("wheelWord")} {t("step2.bullet1After")}
        </DetailBullet>
      );
    }

    if (stepKey === "step2" && key === "bullet2") {
      return (
        <DetailBullet key={key}>
          {t("step2.bullet2Prefix")} {t("wheelsWord")} {t("step2.bullet2Suffix")}{" "}
          <PacksTextLink>{t("step2.packsLink")}</PacksTextLink>
        </DetailBullet>
      );
    }

    return <DetailBullet key={key}>{t(`${stepKey}.${key}`)}</DetailBullet>;
  };

  return (
    <Card
      className={cn(
        "relative h-full",
        grouped
          ? "border-0 bg-transparent shadow-none rounded-none gap-0 p-0"
          : "items-center text-center gap-0 border border-white/10 bg-card/80 p-8 md:p-10",
      )}>
      {showFreeBadge && (
        <span className="absolute top-5 right-5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-sm md:text-base font-medium text-white">
          {t(`${stepKey}.badge`)}
        </span>
      )}

      <div className="flex h-full w-full flex-col gap-0.5 md:gap-1 pt-1 md:pt-2">
        <div className="flex h-8 md:h-9 shrink-0 items-center justify-center">
          <span className="flex size-9 md:size-10 items-center justify-center rounded-full bg-blue text-on-accent font-bold text-base md:text-lg">
            {stepNumber}
          </span>
        </div>

        <h3 className="min-h-[2.5rem] md:min-h-[2.75rem] shrink-0 flex items-center justify-center text-center text-lg md:text-xl font-semibold text-white px-2 leading-snug">
          {t(`${stepKey}.title`)}
        </h3>

        <p className="min-h-[4.25rem] md:min-h-[4.75rem] shrink-0 flex items-start justify-center text-center text-base md:text-lg text-gray-light leading-snug px-2">
          {t(`${stepKey}.description`)}
        </p>

        {detailKeys.length > 0 && <StepDetails>{detailKeys.map((key) => renderDetail(key))}</StepDetails>}
      </div>
    </Card>
  );
}

export function HowWheelsSection() {
  const t = useTranslations("public.howWorks");

  return (
    <section
      id="how-it-works"
      data-analytics-section="how-it-works"
      aria-labelledby="our-model-title"
      className="py-12 md:py-16 lg:py-20 bg-card/50 border-y border-white/5">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 md:px-8 flex flex-col gap-8 md:gap-10">
        <h2
          id="our-model-title"
          className="reveal md:text-4xl text-xl font-bold text-center">
          <Image
            src={Token}
            className="inline-block align-middle h-[0.9em] w-[0.9em] mr-1.5 -translate-y-[0.06em]"
            alt=""
            width={32}
            height={32}
            aria-hidden="true"
          />
          {t("title")}
        </h2>

        <ol className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-5 md:gap-8 w-full reveal reveal-d1 list-none p-0 m-0 items-stretch">
          <li className="h-full">
            <StepCard
              stepKey="step1"
              stepNumber={1}
              showFreeBadge
              detailKeys={["bullet1", "bullet2"]}
            />
          </li>

          <li className="h-full">
            <div className="relative h-full rounded-[24px] border border-white/15 bg-card/50 p-8 md:p-10 overflow-hidden">
              <span className="absolute top-5 right-5 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-sm md:text-base font-medium text-white">
                <WheelIcon className="h-4 w-4 shrink-0 !align-middle" />
                {t("wheelsWord")}
              </span>

              <div className="relative grid grid-cols-1 md:grid-cols-2 h-full">
                <div
                  className="pointer-events-none absolute top-0 bottom-0 left-1/2 hidden md:block w-px -translate-x-1/2 bg-white/10"
                  aria-hidden="true"
                />
                <div className="md:pr-6 pb-8 md:pb-0 border-b md:border-b-0 border-white/10">
                  <StepCard
                    stepKey="step2"
                    stepNumber={2}
                    detailKeys={["bullet1", "bullet2"]}
                    grouped
                  />
                </div>
                <div className="md:pl-6 pt-8 md:pt-0">
                  <StepCard
                    stepKey="step3"
                    stepNumber={3}
                    detailKeys={["bullet1", "bullet2"]}
                    grouped
                  />
                </div>
              </div>
            </div>
          </li>
        </ol>
      </div>
    </section>
  );
}
