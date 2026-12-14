export type ShowcaseAccent = "green" | "red" | "blue" | "pink" | "yellow";

export type ShowcaseFeatureId = "combatTracker" | "characterSheet" | "characterBuilder" | "liveSession" | "codex";

export const SHOWCASE_ASSETS = {
  hero: {
    image: "/site/showcase/hero-preview.svg",
    imageWebp: "/site/showcase/hero-preview.webp",
    videoMp4: "/site/showcase/hero-loop.mp4",
    videoWebm: "/site/showcase/hero-loop.webm",
  },
  features: {
    combatTracker: "/site/showcase/combat-tracker.webp",
    characterSheet: "/site/showcase/character-sheet.webp",
    characterBuilder: "/site/showcase/character-builder.webp",
    liveSession: "/site/showcase/live-session.webp",
    codex: "/site/showcase/codex.webp",
  },
  featuresMobile: {
    combatTracker: "/site/showcase/combat-tracker-mobile.webp",
    characterSheet: "/site/showcase/character-sheet-mobile.webp",
    characterBuilder: "/site/showcase/character-builder-mobile.webp",
    liveSession: "/site/showcase/live-session-mobile.webp",
    codex: "/site/showcase/codex-mobile.webp",
  },
} as const;

export const SHOWCASE_IMAGE_DIMENSIONS: Record<ShowcaseFeatureId, { width: number; height: number }> = {
  combatTracker: { width: 4110, height: 2568 },
  characterSheet: { width: 4110, height: 2568 },
  characterBuilder: { width: 4112, height: 2568 },
  liveSession: { width: 4110, height: 2568 },
  codex: { width: 4110, height: 2568 },
};

/** Phone viewport the mobile screenshots are captured at, in CSS pixels (FR-public-site, key features). */
export const SHOWCASE_PHONE_VIEWPORT = { width: 393, height: 852 } as const;

/** Device pixel ratio of the mobile screenshots: 393×852 captured at 3× gives 1179×2556 files. */
const SHOWCASE_PHONE_SCALE = 3;

const SHOWCASE_PHONE_IMAGE = {
  width: SHOWCASE_PHONE_VIEWPORT.width * SHOWCASE_PHONE_SCALE,
  height: SHOWCASE_PHONE_VIEWPORT.height * SHOWCASE_PHONE_SCALE,
};

/** Mobile screenshots: full phone screens, shown in the phone frame below `md`. */
export const SHOWCASE_MOBILE_IMAGE_DIMENSIONS: Record<ShowcaseFeatureId, { width: number; height: number }> = {
  combatTracker: SHOWCASE_PHONE_IMAGE,
  characterSheet: SHOWCASE_PHONE_IMAGE,
  characterBuilder: SHOWCASE_PHONE_IMAGE,
  liveSession: SHOWCASE_PHONE_IMAGE,
  codex: SHOWCASE_PHONE_IMAGE,
};

/** Shared carousel frame (16:10). Overlap into hero = 1/10 of frame height ≈ 6.25% of width. */
export const SHOWCASE_FRAME = {
  width: 4112,
  height: 2570,
  aspectClass: "aspect-[16/10]",
  /**
   * margin-top % of containing-block width = 0.1 × (10/16).
   * Must sit inside max-w-7xl so % tracks the frame, not the viewport.
   */
  overlapMarginClass: "-mt-[6.25%]",
  /**
   * Min height of the hero's bottom spacer: overlap (6.25% of the frame width,
   * capped at max-w-7xl) + gap, minus the hero's own pb and plus its content
   * translate-y — keeps the peek from covering the hero CTAs on short viewports.
   */
  heroClearanceClass:
    "min-h-[calc(min(100vw,80rem)*0.0625_-_0.25rem)] sm:min-h-[calc(min(100vw,80rem)*0.0625_+_0.5rem)]",
} as const;
