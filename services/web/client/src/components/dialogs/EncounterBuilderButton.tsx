"use client";

import { Scale } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { EncounterBuilderDialog } from "@/components/dialogs/EncounterBuilderDialog";
import { useCodexHealth } from "@/hooks/useCodexHealth";
import { cn } from "@/lib/utils";
import type { Group } from "@/types/campaign";

interface EncounterBuilderButtonProps {
  onCreateGroup: (data: { label: string }) => Promise<Group>;
  onRefreshGroups: () => Promise<void>;
  className?: string;
}

/**
 * Icon-only `secondary` button next to « Créer un groupe », opening the Encounter builder. Grayed while the community
 * library is unavailable: it stays focusable (`aria-disabled`) so its tooltip gives the reason.
 * @see FR-group-npc-encounter-builder
 */
export function EncounterBuilderButton({ onCreateGroup, onRefreshGroups, className }: EncounterBuilderButtonProps) {
  const t = useTranslations("sidebar.encounterBuilder");
  const tMagic = useTranslations("characterDetail.magic");
  const { isAvailable } = useCodexHealth();
  const label = isAvailable ? t("openLabel") : tMagic("codexUnavailable");

  const button = (
    <Button
      type="button"
      variant="secondary"
      size="icon"
      aria-label={isAvailable ? t("openLabel") : `${t("openLabel")} — ${tMagic("codexUnavailable")}`}
      aria-disabled={!isAvailable || undefined}
      onClick={isAvailable ? undefined : (event) => event.preventDefault()}
      className={cn(!isAvailable && "cursor-not-allowed opacity-50 hover:bg-gray-middle-light", className)}>
      <Scale aria-hidden="true" />
    </Button>
  );

  return (
    <Tooltip>
      {isAvailable ? (
        <EncounterBuilderDialog
          onCreateGroup={onCreateGroup}
          onRefreshGroups={onRefreshGroups}>
          <TooltipTrigger asChild>{button}</TooltipTrigger>
        </EncounterBuilderDialog>
      ) : (
        <TooltipTrigger asChild>{button}</TooltipTrigger>
      )}
      <TooltipContent side="top">{label}</TooltipContent>
    </Tooltip>
  );
}
