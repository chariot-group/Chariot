"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { useIsTouchDevice } from "@/hooks/use-mobile";
import { canStartPull, pullDistance, PULL_REFRESH_THRESHOLD, shouldRefresh } from "@/lib/pullToRefresh";

/**
 * Main content of the app shell, with pull to refresh on touch devices: pulling down from the top of the content
 * shows an indicator that follows the finger, and releasing past the threshold reloads the page.
 * @see FR-frontend-design (Touch devices)
 */
export default function PullToRefresh({ children, className }: { children: ReactNode; className?: string }) {
  const isTouch = useIsTouchDevice();
  const rootRef = useRef<HTMLDivElement>(null);
  const [distance, setDistance] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const root = rootRef.current;
    if (!isTouch || !root) return;

    let start: { x: number; y: number } | null = null;
    let current = 0;

    const onStart = (event: TouchEvent) => {
      const touch = event.touches[0];
      start =
        event.touches.length === 1 && canStartPull(event.target as Element, root, document)
          ? { x: touch.clientX, y: touch.clientY }
          : null;
    };
    const onMove = (event: TouchEvent) => {
      if (!start) return;
      const touch = event.touches[0];
      current = pullDistance(touch.clientX - start.x, touch.clientY - start.y);
      setDistance(current);
    };
    const onEnd = () => {
      if (start && shouldRefresh(current)) {
        setRefreshing(true);
        window.location.reload();
      } else {
        setDistance(0);
      }
      start = null;
      current = 0;
    };

    root.addEventListener("touchstart", onStart, { passive: true, capture: true });
    root.addEventListener("touchmove", onMove, { passive: true, capture: true });
    root.addEventListener("touchend", onEnd, { capture: true });
    root.addEventListener("touchcancel", onEnd, { capture: true });
    return () => {
      root.removeEventListener("touchstart", onStart, { capture: true });
      root.removeEventListener("touchmove", onMove, { capture: true });
      root.removeEventListener("touchend", onEnd, { capture: true });
      root.removeEventListener("touchcancel", onEnd, { capture: true });
    };
  }, [isTouch]);

  const shown = refreshing ? PULL_REFRESH_THRESHOLD : distance;
  const ready = refreshing || shouldRefresh(distance);

  return (
    <div
      ref={rootRef}
      className={cn("relative", className)}>
      {shown > 0 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-40 flex justify-center"
          style={{ transform: `translateY(${shown - 40}px)` }}>
          <span
            className={cn(
              "flex size-9 items-center justify-center rounded-full border border-frame bg-card shadow-md transition-colors",
              ready ? "text-primary-light" : "text-muted-foreground",
            )}>
            <RefreshCw
              className={cn("size-4", refreshing && "animate-spin")}
              style={refreshing ? undefined : { transform: `rotate(${(distance / PULL_REFRESH_THRESHOLD) * 270}deg)` }}
            />
          </span>
        </div>
      )}
      {children}
    </div>
  );
}
