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

/** Text in the tone: tab numbers and typographic marks (never body text). No icon tile on public pages (design.md §2.5). */
export const TONE_TEXT: Record<PublicTone, string> = {
  violet: "text-primary-light",
  blue: "text-blue",
  green: "text-green",
  red: "text-red",
  pink: "text-pink",
  yellow: "text-yellow",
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
