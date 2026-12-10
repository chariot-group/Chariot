"use client";

import { useMemo } from "react";
import { ChromeWindow, createChromeTheme } from "@/vendor/react-chrome-mockup/react-chrome-mockup.js";
import "@/vendor/react-chrome-mockup/react-chrome-mockup.css";
import { cn } from "@/lib/utils";

/** Decorative marketing URL — not derived from env (avoids localhost in local/dev). */
export const SHOWCASE_BROWSER_URL = "https://chariot.tools";

const SHOWCASE_TABS = [{ id: 1, title: "Chariot", favicon: "/favicon.svg" }] as const;

type FrameShellProps = {
  children: React.ReactNode;
  className?: string;
};

/** Full Chrome mockup — desktop (`md+`). */
export function ShowcaseBrowserFrame({ children, className }: FrameShellProps) {
  const theme = useMemo(() => createChromeTheme({ mode: "baseline", isDark: true }), []);

  return (
    <div className={cn("showcase-chrome-frame w-full", className)}>
      <ChromeWindow
        tabs={[...SHOWCASE_TABS]}
        activeTabId={1}
        theme={theme}
        url={SHOWCASE_BROWSER_URL}
        width="100%"
        height="auto"
        platform="mac"
        onTabClick={() => undefined}
        onTabClose={() => undefined}
        onNewTab={() => undefined}>
        <div className="relative h-full w-full bg-background">{children}</div>
      </ChromeWindow>
    </div>
  );
}

/** Slim mini-browser chrome — mobile (below `md`). */
export function ShowcaseMiniBrowserFrame({ children, className }: FrameShellProps) {
  return (
    <div
      className={cn(
        "w-full overflow-hidden rounded-[12px] border border-white/15 bg-gray-middle-light shadow-2xl shadow-black/40",
        className,
      )}>
      <div
        className="flex items-center gap-2 border-b border-white/10 px-3 py-2"
        aria-hidden="true">
        {/* Window controls of the illustrated browser: decorative, fixed colors on purpose. */}
        <div className="flex shrink-0 items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-[#ff5f57]" />
          <span className="size-2.5 rounded-full bg-[#febc2e]" />
          <span className="size-2.5 rounded-full bg-[#28c840]" />
        </div>
        <div className="flex h-6 min-w-0 flex-1 items-center justify-center gap-1.5 truncate rounded-md bg-black/45 px-2.5 text-[10px] text-white/50">
          <span className="size-2.5 shrink-0 rounded-[2px] border border-white/25" />
          <span className="truncate">{SHOWCASE_BROWSER_URL}</span>
        </div>
      </div>
      <div className="bg-background">{children}</div>
    </div>
  );
}
