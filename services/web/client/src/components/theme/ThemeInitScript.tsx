"use client";

import { THEME_INIT_SCRIPT } from "@/lib/theme";

/**
 * Inline theme script, run by the browser while it parses the server HTML (no flash of the other theme).
 * A locale change renders the root layout on the client, where React cannot run scripts and reports an error:
 * there the tag is a data block, and `ThemeSync` applies the theme instead.
 */
export default function ThemeInitScript() {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }}
    />
  );
}
