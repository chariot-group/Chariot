import { cn } from "@/lib/utils";

/**
 * Domain colors of the app (docs/design.md §2.2) used to color the public home page sections. Colors go on titles
 * accents, marks and fills only, never on body text (docs/design.md §2.1.2); every entry is a token, so both themes
 * follow `globals.css`.
 */
export type PublicTone = "violet" | "blue" | "green" | "red" | "pink" | "yellow";

/** Solid fill: section accent bars, list bullets. */
export const TONE_FILL: Record<PublicTone, string> = {
  violet: "bg-primary",
  blue: "bg-blue",
  green: "bg-green",
  red: "bg-red",
  pink: "bg-pink",
  yellow: "bg-yellow",
};

/**
 * Text on a solid tone fill: `on-accent` for the domain colors; the violet keeps `primary-foreground` (white in both
 * themes) because black on it falls under 4.5:1 in dark (docs/design.md §2.1.2).
 */
export const TONE_ON_FILL: Record<PublicTone, string> = {
  violet: "text-primary-foreground",
  blue: "text-on-accent",
  green: "text-on-accent",
  red: "text-on-accent",
  pink: "text-on-accent",
  yellow: "text-on-accent",
};

/** Decorative bar under a left-aligned section `h2` (never under a centered one). */
export function SectionAccent({ tone, className }: { tone: PublicTone; className?: string }) {
  return (
    <span
      aria-hidden="true"
      data-testid="section-accent"
      data-tone={tone}
      className={cn("block h-1 w-12 rounded-full", TONE_FILL[tone], className)}
    />
  );
}
