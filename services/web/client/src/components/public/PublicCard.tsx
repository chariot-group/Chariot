import type { ComponentProps } from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/**
 * Surface of a public page section: the home page alternates the app background and the card surface
 * (docs/design.md §2.5, FR-public-site — Chariot surfaces).
 */
export type PublicSurface = "background" | "card";

/** Opaque section fill, without border: only the alternating surface tells sections apart. */
export const PUBLIC_SECTION_SURFACE_CLASS: Record<PublicSurface, string> = {
  background: "bg-background",
  card: "bg-card",
};

/** A card sits one step above its section on the surface ladder (docs/design.md §2.1.1), so it always stands out. */
export const PUBLIC_CARD_SURFACE_CLASS: Record<PublicSurface, string> = {
  background: "bg-card",
  card: "bg-gray-middle-light",
};

/** Chariot card shape for elements that cannot be a `Card` (e.g. `<details>`, `<li>`): no border, opaque surface. */
export function publicCardClass(surface: PublicSurface = "background") {
  return cn("rounded-[24px] text-card-foreground shadow-sm", PUBLIC_CARD_SURFACE_CLASS[surface]);
}

export interface PublicCardProps extends ComponentProps<typeof Card> {
  /** Surface of the section the card sits on. */
  surface?: PublicSurface;
}

/** The app `Card` (no border, `rounded-[24px]`), on the surface one step above its section. */
export function PublicCard({ surface = "background", className, ...props }: PublicCardProps) {
  return (
    <Card
      className={cn(PUBLIC_CARD_SURFACE_CLASS[surface], className)}
      {...props}
    />
  );
}
