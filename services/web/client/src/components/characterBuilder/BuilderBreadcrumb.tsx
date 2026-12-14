"use client";

import { useId, useState } from "react";
import { AlertCircle, Check, ChevronDown, Circle, CircleDot } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { BreadcrumbStep } from "@/lib/characterBuilder/builderNavigation";

const STATE_ICON = { current: CircleDot, complete: Check, error: AlertCircle, unvisited: Circle } as const;

/**
 * Breadcrumb of the builder pages: an ordered list, current step marked `aria-current="step"`, each state given by an
 * icon and a text. On mobile it collapses into a toggle showing the current step (icon + name, like its menu row) with
 * « Étape n sur N » under it.
 * @see FR-ruleset-character-builder — Web builder UI (Pages and breadcrumb, Accessibility)
 */
export function BuilderBreadcrumb({ steps, onSelect }: { steps: BreadcrumbStep[]; onSelect: (key: string) => void }) {
  const t = useTranslations("characterBuilder");
  const [open, setOpen] = useState(false);
  const listId = useId();
  const currentIndex = steps.findIndex((step) => step.state === "current");
  const current = steps[currentIndex];
  const CurrentIcon = STATE_ICON.current;

  return (
    <nav
      aria-label={t("breadcrumbLabel")}
      className="min-w-0">
      <Button
        type="button"
        variant="secondary"
        align="start"
        className="h-auto w-full justify-between py-2 md:hidden"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((value) => !value)}>
        {/* The current step as in its menu row (icon + name), « Étape n sur N » under it to keep the bearings. */}
        <span className="flex min-w-0 items-center gap-2">
          <CurrentIcon
            className="size-4 shrink-0 text-primary-light"
            aria-hidden="true"
          />
          <span className="flex min-w-0 flex-col items-start">
            {current ? (
              <span className="w-full truncate font-semibold text-white">
                {current.label}
                <span className="sr-only">, </span>
              </span>
            ) : null}
            <span className="text-xs font-normal text-muted-foreground">
              {t("stepOf", { current: currentIndex + 1, total: steps.length })}
            </span>
          </span>
          <span className="sr-only">, {open ? t("hideSteps") : t("showSteps")}</span>
        </span>
        <ChevronDown
          className={cn("size-4 shrink-0 transition-transform", open && "rotate-180")}
          aria-hidden="true"
        />
      </Button>
      <ol
        id={listId}
        className={cn(
          "mt-2 flex-col gap-1 md:mt-0 md:flex md:flex-row md:flex-wrap md:gap-2",
          open ? "flex" : "hidden",
        )}>
        {steps.map((step, index) => {
          const Icon = STATE_ICON[step.state];
          return (
            <li
              key={step.key}
              className="min-w-0">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                align="start"
                disabled={!step.reachable}
                aria-current={step.state === "current" ? "step" : undefined}
                onClick={() => {
                  onSelect(step.key);
                  setOpen(false);
                }}
                className={cn(
                  // Where the player is: the selected-row gray of the sidebar and menus (docs/design.md §5.4, §5.5).
                  "w-full min-w-0 font-normal",
                  step.state === "current" && "bg-white/15 font-semibold text-white hover:bg-white/15",
                  step.state === "complete" && "text-white",
                  step.state === "error" && "text-destructive hover:text-destructive",
                  // Not reachable yet: muted text stays readable (no extra dimming of the disabled button).
                  step.state === "unvisited" && "text-muted-foreground disabled:opacity-100",
                )}>
                <Icon
                  className={cn("size-4 shrink-0", step.state === "current" && "text-primary-light")}
                  aria-hidden="true"
                />
                <span className="truncate">
                  <span className="sr-only">{index + 1}. </span>
                  {step.label}
                </span>
                <span className="sr-only">({t(`stepState.${step.state}`)})</span>
              </Button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
