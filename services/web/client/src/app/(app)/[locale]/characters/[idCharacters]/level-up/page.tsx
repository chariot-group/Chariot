"use client";

import { useParams } from "next/navigation";
import CharacterBuilderView from "@/components/characterBuilder/CharacterBuilderView";
import { buildLevelUpBuilderRoutes } from "@/lib/characterBuilder/builderRoutes";

/**
 * Builder in level-up mode for a character of the Player space.
 * Route: /characters/[idCharacters]/level-up
 * @see FR-character-level-up-draft — Builder in level-up mode
 */
export default function CharacterLevelUpPage() {
  const params = useParams<{ idCharacters: string }>();
  return (
    <CharacterBuilderView
      key={params.idCharacters}
      {...buildLevelUpBuilderRoutes(params.idCharacters)}
    />
  );
}
