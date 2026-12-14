import { BatteryFull, Signal, Wifi } from "lucide-react";
import { cn } from "@/lib/utils";

type ShowcasePhoneFrameProps = {
  children: React.ReactNode;
  className?: string;
};

/**
 * Decorative phone around a mobile app screenshot — below `md` (FR-public-site, decision 2026-12-13).
 * Body, camera island, status bar and home indicator are decoration only (`aria-hidden`); the screenshot passed as
 * `children` keeps its own alternative text. Proportions follow a 393×852 pt phone.
 */
export function ShowcasePhoneFrame({ children, className }: ShowcasePhoneFrameProps) {
  return (
    <div
      data-testid="showcase-phone-frame"
      className={cn(
        "mx-auto w-full max-w-[18rem] rounded-[2.75rem] bg-black p-2 shadow-2xl shadow-black/40 ring-1 ring-border",
        className,
      )}>
      <div className="relative overflow-hidden rounded-[2.25rem] bg-background">
        <div
          data-testid="showcase-phone-status-bar"
          aria-hidden="true"
          className="relative flex aspect-[393/54] items-center justify-between px-[8%] text-[11px] font-semibold text-foreground">
          <span className="w-[22%] text-center tabular-nums">9:41</span>
          {/* Camera island: a black pill, like the phone body. */}
          <span className="absolute top-[20%] left-1/2 h-[68%] w-[32%] -translate-x-1/2 rounded-full bg-black" />
          <span className="flex w-[22%] items-center justify-center gap-1">
            <Signal
              className="size-3"
              strokeWidth={2.5}
            />
            <Wifi
              className="size-3"
              strokeWidth={2.5}
            />
            <BatteryFull
              className="size-3.5"
              strokeWidth={2}
            />
          </span>
        </div>
        <div className="relative">
          {children}
          <span
            aria-hidden="true"
            className="absolute bottom-1.5 left-1/2 h-1 w-1/3 -translate-x-1/2 rounded-full bg-foreground/80"
          />
        </div>
      </div>
    </div>
  );
}
