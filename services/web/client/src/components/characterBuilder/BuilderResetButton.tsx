"use client";

import { RotateCcw } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

/**
 * « Réinitialiser » of a builder choice card, in its header next to the counter: unchecks what the player chose.
 * With nothing to reset it stays in place but inert (`aria-disabled`), so the header never moves and the focus is kept
 * after a reset.
 * @see FR-ruleset-character-builder — Web builder UI (Reset a choice)
 */
export function BuilderResetButton({
  title,
  canReset,
  onReset,
}: {
  /** Title of the card, for the accessible name (« Réinitialiser : Langues »). */
  title: string;
  canReset: boolean;
  onReset: () => void;
}) {
  const t = useTranslations("characterBuilder");
  return (
    <button
      type="button"
      aria-label={t("resetChoiceAriaLabel", { title })}
      aria-disabled={!canReset || undefined}
      onClick={() => {
        if (canReset) onReset();
      }}
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-1 text-xs text-muted-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        canReset ? "cursor-pointer hover:text-white" : "cursor-not-allowed opacity-50",
      )}>
      <RotateCcw
        className="size-3.5"
        aria-hidden="true"
      />
      {t("resetChoice")}
    </button>
  );
}

/** Counter and reset button side by side in a card header. */
export function BuilderCardActions({ children }: { children: React.ReactNode }) {
  return <span className="flex items-center gap-3">{children}</span>;
}
