"use client";

import { useCallback, useEffect, useEffectEvent, useState, type FocusEvent, type RefObject } from "react";

/** Delay before the key features section moves to the next feature. @see FR-public-site — Home page, section 4 */
export const FEATURE_AUTOPLAY_MS = 5000;

export type FeatureAutoplayState = {
  reducedMotion: boolean;
  onScreen: boolean;
  hovered: boolean;
  focused: boolean;
  /** The visitor chose a feature: autoplay stops until they press play. */
  stopped: boolean;
  /** The pause button is on. */
  paused: boolean;
};

/** Whether the features move on their own: on screen, untouched, and motion allowed. */
export function isFeatureAutoplayRunning(state: FeatureAutoplayState): boolean {
  return (
    !state.reducedMotion && state.onScreen && !state.hovered && !state.focused && !state.stopped && !state.paused
  );
}

/** Index shown after one autoplay step: the next feature, looping from the last to the first. */
export function nextAutoplayIndex(index: number, count: number): number {
  return count > 0 ? (index + 1) % count : 0;
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(query.matches);
    const onChange = (event: MediaQueryListEvent) => setReduced(event.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

function useOnScreen(rootRef: RefObject<HTMLElement | null>): boolean {
  const [onScreen, setOnScreen] = useState(false);
  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting), { threshold: 0.35 });
    observer.observe(root);
    return () => observer.disconnect();
  }, [rootRef]);
  return onScreen;
}

/**
 * Autoplay of the key features section (WCAG 2.2.2: pausable, stops on interaction, no motion when reduced).
 * `onAdvance` runs every `FEATURE_AUTOPLAY_MS` while `running`; it never moves focus.
 */
export function useFeatureAutoplay({
  rootRef,
  onAdvance,
}: {
  rootRef: RefObject<HTMLElement | null>;
  onAdvance: () => void;
}) {
  const reducedMotion = usePrefersReducedMotion();
  const onScreen = useOnScreen(rootRef);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [stopped, setStopped] = useState(false);
  const [paused, setPaused] = useState(false);
  const running = isFeatureAutoplayRunning({ reducedMotion, onScreen, hovered, focused, stopped, paused });

  const advance = useEffectEvent(onAdvance);
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => advance(), FEATURE_AUTOPLAY_MS);
    return () => window.clearInterval(id);
  }, [running]);

  const stop = useCallback(() => setStopped(true), []);
  /** Pause / play button: play also lifts the stop left by a chosen feature. */
  const togglePaused = useCallback(() => {
    if (paused || stopped) {
      setPaused(false);
      setStopped(false);
    } else {
      setPaused(true);
    }
  }, [paused, stopped]);

  const handlers = {
    onPointerEnter: () => setHovered(true),
    onPointerLeave: () => setHovered(false),
    onFocus: () => setFocused(true),
    onBlur: (event: FocusEvent<HTMLElement>) => {
      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false);
    },
  };

  return { running, reducedMotion, isPaused: paused || stopped, stop, togglePaused, handlers };
}
