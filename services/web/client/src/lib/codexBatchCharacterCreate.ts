import { makeZodMessages } from "@/lib/zodErrorMap";
import type { CodexCreateSelection } from "@/lib/codexCharacterCreate";
import {
  prepareCodexCharacterCreateData,
  type CodexCharacterCreateContext,
} from "@/lib/prepareCodexCharacterCreateData";
import { createNpcSchema, createPlayerSchema } from "@/schemas/character";
import CharacterService, { type CharacterWriteData } from "@/services/CharacterService";
import type { NPC, Player } from "@/types/character";

type Translate = (key: string, values?: Record<string, string | number | Date>) => string;

async function createOne(
  selection: CodexCreateSelection,
  context: CodexCharacterCreateContext,
  schemas: { player: ReturnType<typeof createPlayerSchema>; npc: ReturnType<typeof createNpcSchema> },
): Promise<Player | NPC> {
  const prepared = prepareCodexCharacterCreateData(selection, context);
  if (selection.kind === "player") {
    // Zod output types conditions/stats more loosely than the domain types; same cast as useCharacterForm.
    const parsed = (await schemas.player.parseAsync(prepared)) as CharacterWriteData;
    return CharacterService.createCharacter("players", parsed);
  }
  const parsed = (await schemas.npc.parseAsync(prepared)) as CharacterWriteData;
  return CharacterService.createCharacter("npcs", parsed);
}

/**
 * Creates every selection, continuing after a failure: returns the created characters and the failed count.
 * @see FR-group-npc-encounter-builder (the group is kept when some NPCs fail)
 */
export async function createCharactersFromCodexSelectionsSettled(
  selections: CodexCreateSelection[],
  context: CodexCharacterCreateContext,
  tZod: Translate,
): Promise<{ created: (Player | NPC)[]; failedCount: number }> {
  const zm = makeZodMessages(tZod);
  const schemas = { player: createPlayerSchema(zm), npc: createNpcSchema(zm) };
  const created: (Player | NPC)[] = [];
  let failedCount = 0;

  for (const selection of selections) {
    try {
      created.push(await createOne(selection, context, schemas));
    } catch (error) {
      console.error("Codex character create failed:", error);
      failedCount += 1;
    }
  }

  return { created, failedCount };
}

export async function createCharactersFromCodexSelections(
  selections: CodexCreateSelection[],
  context: CodexCharacterCreateContext,
  tZod: Translate,
): Promise<(Player | NPC)[]> {
  const zm = makeZodMessages(tZod);
  const schemas = { player: createPlayerSchema(zm), npc: createNpcSchema(zm) };
  const created: (Player | NPC)[] = [];

  for (const selection of selections) {
    created.push(await createOne(selection, context, schemas));
  }

  return created;
}
