declare module "@/vendor/react-chrome-mockup/react-chrome-mockup.js" {
  import type { CSSProperties, ReactNode } from "react";

  export type ChromeTheme = Record<string, string>;

  export type ChromeTabData = {
    id: number | string;
    title: string;
    favicon?: string;
  };

  export function createChromeTheme(options?: {
    mode?: "baseline" | "seed" | "grayscale";
    seedColor?: string;
    variant?: string;
    isDark?: boolean;
  }): ChromeTheme;

  export function ChromeWindow(props: {
    tabs: ChromeTabData[];
    activeTabId: number | string;
    theme: ChromeTheme;
    url?: string;
    children?: ReactNode;
    width?: number | string;
    height?: number | string;
    platform?: "mac" | "windows";
    onTabClick?: (id: number | string) => void;
    onTabClose?: (id: number | string) => void;
    onNewTab?: () => void;
    sidePanel?: boolean;
    sidePanelContent?: ReactNode;
    sidePanelTitle?: string;
    onSidePanelClose?: () => void;
    showBookmarkBar?: boolean;
    bookmarks?: unknown[];
    style?: CSSProperties;
  }): ReactNode;

  export const ChromeTab: unknown;
  export const ChromeTabStrip: unknown;
  export const ChromeToolbar: unknown;
  export const ChromeBookmarkBar: unknown;
  export const ChromeSidePanel: unknown;
  export const dims: Record<string, number>;
  export const light: ChromeTheme;
  export const dark: ChromeTheme;
}

declare module "@/vendor/react-chrome-mockup/react-chrome-mockup.css";
