"use client";

import { useParams } from "next/navigation";
import CharacterBuilderView from "@/components/characterBuilder/CharacterBuilderView";
import { buildLevelUpBuilderRoutes } from "@/lib/characterBuilder/builderRoutes";

/**
 * Builder in level-up mode for a character of a campaign group.
 * Route: /campaigns/[idCampaign]/groups/[idGroup]/characters/[idCharacter]/level-up
 * @see FR-character-level-up-draft — Builder in level-up mode
 */
export default function GroupCharacterLevelUpPage() {
  const params = useParams<{ idCampaign: string; idGroup: string; idCharacter: string }>();
  return (
    <CharacterBuilderView
      key={params.idCharacter}
      {...buildLevelUpBuilderRoutes(params.idCharacter, { campaignId: params.idCampaign, groupId: params.idGroup })}
    />
  );
}
