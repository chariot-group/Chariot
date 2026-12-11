"use client";

import { ChromeWindow, type ChromeTheme } from "@/vendor/react-chrome-mockup/react-chrome-mockup.js";
import "@/vendor/react-chrome-mockup/react-chrome-mockup.css";
import { cn } from "@/lib/utils";

/** Decorative marketing URL — not derived from env (avoids localhost in local/dev). */
export const SHOWCASE_BROWSER_URL = "https://chariot.tools";

const SHOWCASE_TABS = [{ id: 1, title: "Chariot", favicon: "/favicon.svg" }] as const;

type FrameShellProps = {
  children: React.ReactNode;
  className?: string;
};

/**
 * Chariot colors for the illustrated browser (FR-public-site, docs/design.md §2.5): app surface tokens instead of the
 * stock Chrome palette, so the frame follows both themes. Every key of the mockup theme is set.
 */
export const CHARIOT_CHROME_THEME: ChromeTheme = {
  frame: "var(--background)",
  frameInactive: "var(--background)",
  tabStripBg: "var(--background)",
  headerContainerBg: "var(--background)",
  toolbar: "var(--card)",
  activeTabBg: "var(--card)",
  toolbarText: "var(--foreground)",
  activeTabText: "var(--foreground)",
  omniboxText: "var(--foreground)",
  toolbarIcon: "var(--muted-foreground)",
  inactiveTabText: "var(--muted-foreground)",
  omniboxTextDim: "var(--muted-foreground)",
  inactiveTabHover: "var(--gray-middle-light)",
  omniboxBg: "var(--gray-middle-light)",
  omniboxBgHover: "var(--gray)",
  omniboxActionHover: "var(--gray)",
  toolbarBtnHover: "var(--gray)",
  separator: "var(--border)",
  tabDivider: "var(--border)",
  accent: "var(--primary)",
};

/** Few pixels of Chariot background around the screenshot, so it never touches the frame edges. */
export const SHOWCASE_SCREEN_PADDING_CLASS = "bg-background p-1.5 md:p-2";

/** Full Chrome mockup — desktop (`md+`). */
export function ShowcaseBrowserFrame({ children, className }: FrameShellProps) {
  return (
    <div className={cn("showcase-chrome-frame w-full", className)}>
      <ChromeWindow
        tabs={[...SHOWCASE_TABS]}
        activeTabId={1}
        theme={CHARIOT_CHROME_THEME}
        url={SHOWCASE_BROWSER_URL}
        width="100%"
        height="auto"
        platform="mac"
        onTabClick={() => undefined}
        onTabClose={() => undefined}
        onNewTab={() => undefined}>
        <div className={cn("relative h-full w-full", SHOWCASE_SCREEN_PADDING_CLASS)}>{children}</div>
      </ChromeWindow>
    </div>
  );
}

/** Slim mini-browser chrome — mobile (below `md`). */
export function ShowcaseMiniBrowserFrame({ children, className }: FrameShellProps) {
  return (
    <div className={cn("w-full overflow-hidden rounded-[12px] bg-card shadow-2xl shadow-black/40", className)}>
      <div
        className="flex items-center gap-2 border-b border-border px-3 py-2"
        aria-hidden="true">
        {/* Window controls of the illustrated browser: decorative, fixed colors on purpose. */}
        <div className="flex shrink-0 items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-[#ff5f57]" />
          <span className="size-2.5 rounded-full bg-[#febc2e]" />
          <span className="size-2.5 rounded-full bg-[#28c840]" />
        </div>
        <div className="flex h-6 min-w-0 flex-1 items-center justify-center gap-1.5 truncate rounded-md bg-gray-middle-light px-2.5 text-[10px] text-muted-foreground">
          <span className="size-2.5 shrink-0 rounded-[2px] border border-muted-foreground" />
          <span className="truncate">{SHOWCASE_BROWSER_URL}</span>
        </div>
      </div>
      <div className={SHOWCASE_SCREEN_PADDING_CLASS}>{children}</div>
    </div>
  );
}
