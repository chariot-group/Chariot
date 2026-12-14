import { describe, expect, it } from "vitest";
import {
  FEATURE_AUTOPLAY_MS,
  isFeatureAutoplayRunning,
  nextAutoplayIndex,
  type FeatureAutoplayState,
} from "@/hooks/public/useFeatureAutoplay";

/** FR-public-site — Home page, section 4 (autoplay) */
describe("key features autoplay", () => {
  const idle: FeatureAutoplayState = {
    reducedMotion: false,
    onScreen: true,
    hovered: false,
    focused: false,
    stopped: false,
    paused: false,
  };

  it("nominal: runs on screen every 5 s and moves to the next feature, looping", () => {
    expect(FEATURE_AUTOPLAY_MS).toBe(5000);
    expect(isFeatureAutoplayRunning(idle)).toBe(true);
    expect(nextAutoplayIndex(0, 5)).toBe(1);
    expect(nextAutoplayIndex(4, 5)).toBe(0);
  });

  it("edge: hover, focus inside, a chosen feature, the pause button or leaving the screen each hold it", () => {
    for (const key of ["hovered", "focused", "stopped", "paused"] as const) {
      expect(isFeatureAutoplayRunning({ ...idle, [key]: true }), key).toBe(false);
    }
    expect(isFeatureAutoplayRunning({ ...idle, onScreen: false })).toBe(false);
  });

  it("guard: never runs with prefers-reduced-motion, and survives an empty list", () => {
    expect(isFeatureAutoplayRunning({ ...idle, reducedMotion: true })).toBe(false);
    expect(nextAutoplayIndex(0, 0)).toBe(0);
  });
});
