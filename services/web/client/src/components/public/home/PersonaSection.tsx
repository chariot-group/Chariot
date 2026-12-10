"use client";

import Image from "next/image";
import { Check, Crown, UserRound, X } from "lucide-react";
import { useId, useState } from "react";
import { useTranslations } from "next-intl";
import LogoTypo from "@public/site/logo_typo.svg";
import { cn } from "@/lib/utils";
import { posthog } from "@/lib/public/posthog";
import { SectionAccent } from "@/components/public/home/publicTones";

type PersonaTab = "gm" | "player";

const PERSONA_ITEMS: Record<PersonaTab, readonly string[]> = {
  gm: ["item1", "item2", "item3", "item4", "item5"],
  player: ["item1", "item2", "item3", "item4"],
};

export function PersonaSection() {
  const t = useTranslations("public.personas");
  const [activeTab, setActiveTab] = useState<PersonaTab>("gm");

  const handleTabChange = (tab: PersonaTab) => {
    if (tab !== activeTab) posthog.capture("persona_selected", { persona: tab });
    setActiveTab(tab);
  };

  const tablistId = useId();
  const gmPanelId = useId();
  const playerPanelId = useId();
  const panelId = activeTab === "gm" ? gmPanelId : playerPanelId;

  return (
    <section
      id="personas"
      data-analytics-section="personas"
      aria-labelledby="personas-title"
      className="py-12 md:py-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 md:px-8 flex flex-col gap-8 md:gap-10">
        <div className="flex flex-col gap-2 reveal">
          <h2
            id="personas-title"
            className="md:text-4xl text-xl font-bold">
            {t("title")}
          </h2>
          <SectionAccent tone="blue" />
          <p className="text-base md:text-lg text-gray-light leading-relaxed w-full">{t("description")}</p>
        </div>

        <div className="reveal reveal-d1 flex flex-col gap-6 md:gap-8">
          <div
            role="tablist"
            id={tablistId}
            aria-label={t("tabsAria")}
            onKeyDown={(event) => {
              // Two tabs: arrows, Home and End all move to the other one (WAI-ARIA tabs pattern).
              if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
              event.preventDefault();
              const next: PersonaTab =
                event.key === "Home" ? "gm" : event.key === "End" ? "player" : activeTab === "gm" ? "player" : "gm";
              handleTabChange(next);
              document.getElementById(`${tablistId}-${next}`)?.focus();
            }}
            className="flex flex-wrap gap-2 justify-center md:justify-start">
            <PersonaTabButton
              id={`${tablistId}-gm`}
              active={activeTab === "gm"}
              onClick={() => handleTabChange("gm")}
              controls={gmPanelId}
              icon={Crown}
              label={t("tabGm")}
              accentClassName="text-yellow"
            />
            <PersonaTabButton
              id={`${tablistId}-player`}
              active={activeTab === "player"}
              onClick={() => handleTabChange("player")}
              controls={playerPanelId}
              icon={UserRound}
              label={t("tabPlayer")}
              accentClassName="text-blue"
            />
          </div>

          <div
            role="tabpanel"
            id={panelId}
            aria-labelledby={`${tablistId}-${activeTab}`}
            className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12">
            <ComparisonColumn
              title={t("withoutTitle")}
              variant="without"
              items={PERSONA_ITEMS[activeTab].map((key) => t(`${activeTab}.without.${key}`))}
            />
            <ComparisonColumn
              title={t("withTitle")}
              variant="with"
              items={PERSONA_ITEMS[activeTab].map((key) => ({
                title: t(`${activeTab}.with.${key}Title`),
                description: t(`${activeTab}.with.${key}Description`),
              }))}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

function PersonaTabButton({
  id,
  active,
  onClick,
  controls,
  icon: Icon,
  label,
  accentClassName,
}: {
  id: string;
  active: boolean;
  onClick: () => void;
  controls: string;
  icon: typeof Crown;
  label: string;
  accentClassName: string;
}) {
  return (
    <button
      type="button"
      role="tab"
      id={id}
      tabIndex={active ? 0 : -1}
      aria-selected={active}
      aria-controls={controls}
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors cursor-pointer",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white",
        active
          ? "border-white/20 bg-white/[0.06] text-white"
          : "border-transparent text-white/70 hover:bg-white/[0.03]",
      )}>
      {/* Same pill as the key features tabs; the icon keeps its color in both states. */}
      <Icon
        className={cn("size-4 shrink-0", accentClassName)}
        aria-hidden="true"
      />
      {label}
    </button>
  );
}

function ComparisonColumn({
  title,
  variant,
  items,
}: {
  title: string;
  variant: "without" | "with";
  items: string[] | { title: string; description: string }[];
}) {
  const isWithout = variant === "without";

  return (
    <div className="flex flex-col gap-5 md:gap-6">
      <div className="flex items-center justify-center md:justify-start gap-2.5 min-h-9">
        <h3 className="text-lg md:text-xl font-semibold text-white">{title}</h3>
        <Image
          src={LogoTypo}
          alt="Chariot"
          width={100}
          height={28}
          className="h-6 md:h-7 w-auto"
        />
      </div>
      <ul className="flex flex-col gap-4 md:gap-5">
        {items.map((item, index) => {
          const key = typeof item === "string" ? item : `${item.title}-${index}`;

          return (
            <li
              key={key}
              className="flex gap-3.5 items-start">
              <span
                className={cn(
                  "mt-1 flex size-6 shrink-0 items-center justify-center rounded-full",
                  isWithout ? "bg-red/20 text-red" : "bg-green/20 text-green",
                )}
                aria-hidden="true">
                {isWithout ? (
                  <X
                    className="size-3.5"
                    strokeWidth={3}
                  />
                ) : (
                  <Check
                    className="size-3.5"
                    strokeWidth={3}
                  />
                )}
              </span>
              {typeof item === "string" ? (
                <span className="text-base md:text-lg text-gray-light leading-relaxed">{item}</span>
              ) : (
                <p className="text-base md:text-lg text-gray-light leading-relaxed">
                  <span className="font-semibold text-white">{item.title}</span>
                  {" : "}
                  {item.description}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
