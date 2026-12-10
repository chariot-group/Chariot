"use client";

import { Pause, Play } from "lucide-react";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import { useLocale, useTranslations } from "next-intl";
import { AssetSlot } from "@/components/public/home/AssetSlot";
import { ShowcaseBrowserFrame, ShowcaseMiniBrowserFrame } from "@/components/public/home/ShowcaseBrowserFrame";
import { SectionAccent, TONE_FILL, type PublicTone } from "@/components/public/home/publicTones";
import { Button } from "@/components/ui/button";
import {
  SHOWCASE_ASSETS,
  SHOWCASE_FRAME,
  SHOWCASE_IMAGE_DIMENSIONS,
  SHOWCASE_MOBILE_ASPECT_CLASS,
  SHOWCASE_MOBILE_IMAGE_DIMENSIONS,
  type ShowcaseFeatureId,
} from "@/constants/public/showcase-assets";
import type { Locale } from "@/i18n/request";
import { nextAutoplayIndex, useFeatureAutoplay } from "@/hooks/public/useFeatureAutoplay";
import { registerHref } from "@/lib/public/authLinks";
import { posthog } from "@/lib/public/posthog";
import { cn } from "@/lib/utils";

export type FeatureKey = "builder" | "characterSheet" | "sessions" | "combat" | "codex";

/** Key features, in display order; `screenshot` only when a capture exists. `codex` is the community library. */
export const FEATURES: ReadonlyArray<{
  key: FeatureKey;
  tone: PublicTone;
  screenshot?: ShowcaseFeatureId;
}> = [
  { key: "builder", tone: "violet", screenshot: "characterBuilder" },
  { key: "characterSheet", tone: "blue", screenshot: "characterSheet" },
  { key: "sessions", tone: "pink" },
  { key: "combat", tone: "red", screenshot: "combatTracker" },
  { key: "codex", tone: "yellow", screenshot: "codex" },
];

export type FeaturePoint = { title: string; text: string };

/** Index reached by a tabs-pattern key from `index`, or `undefined` for any other key. */
export function nextFeatureIndex(key: string, index: number, count: number): number | undefined {
  switch (key) {
    case "ArrowDown":
    case "ArrowRight":
      return (index + 1) % count;
    case "ArrowUp":
    case "ArrowLeft":
      return (index - 1 + count) % count;
    case "Home":
      return 0;
    case "End":
      return count - 1;
    default:
      return undefined;
  }
}

/**
 * Key features of Chariot, one section: tabs, then the selected feature's screenshot with its key point cards
 * (left of it from `lg`, under it below);
 * the selection moves on its own every 5 s (`useFeatureAutoplay`).
 * Replaces the former « Encore plus avec un compte gratuit » cards and showcase carousel.
 * @see FR-public-site — Home page, section 4
 */
export function FeaturesSection({ initialIndex = 0 }: { initialIndex?: number }) {
  const t = useTranslations("public.features");
  const locale = useLocale() as Locale;
  const [selected, setSelected] = useState(initialIndex);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const sectionRef = useRef<HTMLElement>(null);
  const baseId = useId();
  const feature = FEATURES[selected];
  const autoplay = useFeatureAutoplay({
    rootRef: sectionRef,
    onAdvance: () => setSelected((index) => nextAutoplayIndex(index, FEATURES.length)),
  });

  const select = (index: number, trigger: "tab" | "keyboard") => {
    autoplay.stop();
    setSelected(index);
    posthog.capture("showcase_slide_viewed", { trigger, slide: FEATURES[index].key });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const next = nextFeatureIndex(event.key, index, FEATURES.length);
    if (next === undefined) return;
    event.preventDefault();
    select(next, "keyboard");
    tabRefs.current[next]?.focus();
  };

  return (
    <section
      ref={sectionRef}
      id="features"
      aria-labelledby="features-title"
      data-analytics-section="features"
      className="scroll-mt-20 py-12 md:py-20 bg-card/50 border-y border-white/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-8 flex flex-col gap-8">
        <div className="flex flex-col gap-3 reveal">
          <h2
            id="features-title"
            className="md:text-4xl text-2xl font-bold">
            {t("title")}
          </h2>
          <SectionAccent tone="blue" />
          <p className="text-base md:text-lg text-gray-light leading-relaxed max-w-3xl">{t("description")}</p>
        </div>

        <div className="flex flex-col gap-3 reveal reveal-d1">
          {!autoplay.reducedMotion && (
            <div className="flex justify-end">
              <button
                type="button"
                data-testid="features-autoplay-toggle"
                onClick={autoplay.togglePaused}
                aria-label={autoplay.isPaused ? t("autoplayPlay") : t("autoplayPause")}
                className="flex size-9 items-center justify-center rounded-full border border-white/10 text-white/70 transition-colors cursor-pointer hover:bg-white/[0.06] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
                {autoplay.isPaused ? (
                  <Play
                    className="size-4"
                    aria-hidden="true"
                  />
                ) : (
                  <Pause
                    className="size-4"
                    aria-hidden="true"
                  />
                )}
              </button>
            </div>
          )}
          <div
            className="flex flex-col gap-6 lg:gap-8"
            {...autoplay.handlers}>
            <div
              role="tablist"
              aria-label={t("listLabel")}
              className="flex gap-2 overflow-x-auto scrollbar-none -mx-4 px-4 sm:mx-0 sm:px-0 md:flex-wrap md:overflow-visible lg:grid lg:grid-cols-5">
              {FEATURES.map(({ key, tone }, index) => {
                const isSelected = index === selected;
                return (
                  <button
                    key={key}
                    ref={(node) => {
                      tabRefs.current[index] = node;
                    }}
                    id={`${baseId}-tab-${key}`}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    aria-controls={`${baseId}-panel`}
                    tabIndex={isSelected ? 0 : -1}
                    data-tone={tone}
                    onClick={() => select(index, "tab")}
                    onKeyDown={(event) => onKeyDown(event, index)}
                    className={cn(
                      "relative flex shrink-0 items-baseline gap-2.5 rounded-full border px-4 py-2 text-left transition-colors cursor-pointer lg:rounded-[15px] lg:py-3",
                      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white",
                      isSelected ? "border-white/20 bg-white/[0.06]" : "border-transparent hover:bg-white/[0.03]",
                    )}>
                    <span
                      aria-hidden="true"
                      data-testid="feature-dot"
                      className={cn(
                        "size-2 shrink-0 self-center rounded-full",
                        TONE_FILL[tone],
                        !isSelected && "opacity-50",
                      )}
                    />
                    <span
                      className={cn(
                        "whitespace-nowrap text-sm font-semibold lg:whitespace-normal xl:text-base",
                        isSelected ? "text-white" : "text-white/70",
                      )}>
                      {t(`${key}.title`)}
                    </span>
                    {isSelected && autoplay.running && (
                      <span
                        key={`progress-${selected}`}
                        aria-hidden="true"
                        data-testid="feature-autoplay-progress"
                        className={cn(
                          "feature-autoplay-progress pointer-events-none absolute inset-x-3 bottom-0 h-0.5 origin-left rounded-full",
                          TONE_FILL[tone],
                        )}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div
              id={`${baseId}-panel`}
              role="tabpanel"
              aria-labelledby={`${baseId}-tab-${feature.key}`}
              className="grid items-center gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,5fr)] lg:gap-6">
              <div className="w-full lg:order-2">
                {feature.screenshot ? (
                  <FeatureScreenshot
                    key={feature.screenshot}
                    id={feature.screenshot}
                    alt={t(`${feature.key}.alt`)}
                  />
                ) : (
                  <FeatureIllustration
                    key={`illustration-${feature.key}`}
                    title={t(`${feature.key}.title`)}
                    tone={feature.tone}
                  />
                )}
              </div>
              <FeaturePoints
                key={`points-${feature.key}`}
                points={t.raw(`${feature.key}.points`) as FeaturePoint[]}
              />
            </div>
          </div>
        </div>

        <div className="flex justify-center">
          <Button
            asChild
            variant="secondary"
            size="lg">
            <a
              href={registerHref(locale)}
              onClick={() => posthog.capture("register_cta_clicked", { location: "features" })}>
              {t("cta")}
            </a>
          </Button>
        </div>
      </div>
    </section>
  );
}

/** Key point cards of the selected feature (title + one sentence, no icon): left of the image from `lg`, under it below. */
function FeaturePoints({ points }: { points: FeaturePoint[] }) {
  return (
    <ul
      data-testid="feature-points"
      className="showcase-carousel-fade grid w-full gap-3 sm:grid-cols-3 lg:order-1 lg:grid-cols-1 lg:gap-4">
      {points.map((point) => (
        <li
          key={point.title}
          className="flex flex-col gap-1 rounded-[15px] border border-white/10 bg-card p-4 lg:p-5">
          <span className="text-sm font-semibold text-white md:text-base">{point.title}</span>
          <span className="text-sm leading-relaxed text-white/70">{point.text}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Typographic stand-in for a feature without screenshot (title and a colored bar, no icon): same footprint as the browser
 * frame, so the page does not jump.
 */
function FeatureIllustration({ title, tone }: { title: string; tone: PublicTone }) {
  return (
    <div
      data-testid="feature-illustration"
      aria-hidden="true"
      className="showcase-carousel-fade flex aspect-[4/3] w-full flex-col items-start justify-end gap-4 rounded-[12px] border border-white/10 bg-background p-6 md:aspect-[16/10] md:p-10">
      <span className={cn("block h-1.5 w-16 rounded-full", TONE_FILL[tone])} />
      <span className="text-3xl font-semibold text-white md:text-5xl">{title}</span>
    </div>
  );
}

function FeatureScreenshot({ id, alt }: { id: ShowcaseFeatureId; alt: string }) {
  return (
    <div className="showcase-carousel-fade">
      <div className="md:hidden">
        <ShowcaseMiniBrowserFrame>
          <div className={cn("relative w-full overflow-hidden", SHOWCASE_MOBILE_ASPECT_CLASS[id])}>
            <AssetSlot
              src={SHOWCASE_ASSETS.featuresMobile[id]}
              alt={alt}
              variant="bare"
              width={SHOWCASE_MOBILE_IMAGE_DIMENSIONS[id].width}
              height={SHOWCASE_MOBILE_IMAGE_DIMENSIONS[id].height}
              className="absolute inset-0 h-full w-full max-w-none rounded-none border-0 shadow-none object-contain object-top"
            />
          </div>
        </ShowcaseMiniBrowserFrame>
      </div>
      <div className="hidden md:block">
        <ShowcaseBrowserFrame>
          <div className={cn("relative w-full overflow-hidden", SHOWCASE_FRAME.aspectClass)}>
            <AssetSlot
              src={SHOWCASE_ASSETS.features[id]}
              alt={alt}
              variant="bare"
              width={SHOWCASE_IMAGE_DIMENSIONS[id].width}
              height={SHOWCASE_IMAGE_DIMENSIONS[id].height}
              className="absolute inset-0 h-full w-full max-w-none rounded-none border-0 shadow-none object-cover object-top"
            />
          </div>
        </ShowcaseBrowserFrame>
      </div>
    </div>
  );
}
