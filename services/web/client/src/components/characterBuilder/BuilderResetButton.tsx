"use client";

import { RotateCcw } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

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
    <Button
      type="button"
      variant="ghost"
      size="sm"
      aria-label={t("resetChoiceAriaLabel", { title })}
      aria-disabled={!canReset || undefined}
      onClick={() => {
        if (canReset) onReset();
      }}
      // Ghost button (docs/design.md §5.1). Inert, not disabled: it keeps the focus after a reset, with the disabled look.
      className="aria-disabled:cursor-not-allowed aria-disabled:opacity-50 aria-disabled:hover:bg-transparent aria-disabled:hover:text-inherit">
      <RotateCcw aria-hidden="true" />
      {t("resetChoice")}
    </Button>
  );
}

/** Counter (muted text) and reset button (ghost) side by side in a card header. */
export function BuilderCardActions({ children }: { children: React.ReactNode }) {
  return <span className="flex items-center gap-3 [&>span]:text-muted-foreground">{children}</span>;
}
