import type { CodexCreateSelection } from "@/lib/codexCharacterCreate";

export type QueuedCharacterEntry = { key: string; selection: CodexCreateSelection; quantity?: number };

export function toggleCharacterInQueue(
  queue: QueuedCharacterEntry[],
  key: string,
  selection: CodexCreateSelection,
): QueuedCharacterEntry[] {
  const existingIndex = queue.findIndex((entry) => entry.key === key);
  if (existingIndex >= 0) {
    return queue.filter((_, index) => index !== existingIndex);
  }
  return [...queue, { key, selection }];
}

export function isCharacterQueued(queue: QueuedCharacterEntry[], key: string): boolean {
  return queue.some((entry) => entry.key === key);
}

export function queuedCharacterKeys(queue: QueuedCharacterEntry[]): Set<string> {
  return new Set(queue.map((entry) => entry.key));
}

/** Queue entries for display: most recently added first. Does not change the batch creation order. */
export function queueEntriesNewestFirst(queue: QueuedCharacterEntry[]): QueuedCharacterEntry[] {
  return [...queue].reverse();
}

export function characterDisplayName(selection: CodexCreateSelection): string {
  const name = selection.draft.firstname?.trim();
  return name || "";
}

/** Copies of one Codex monster created by « Ajouter la sélection ». @see FR-codex-search-filters (Quantity) */
export const CODEX_QUEUE_MIN_QUANTITY = 1;
export const CODEX_QUEUE_MAX_QUANTITY = 20;

export function clampCodexQueueQuantity(quantity: number): number {
  if (!Number.isFinite(quantity)) return CODEX_QUEUE_MIN_QUANTITY;
  return Math.min(CODEX_QUEUE_MAX_QUANTITY, Math.max(CODEX_QUEUE_MIN_QUANTITY, Math.trunc(quantity)));
}

/** Quantity of an entry: monsters (NPC) only, premade players are always 1. */
export function queueEntryQuantity(entry: QueuedCharacterEntry): number {
  return entry.selection.kind === "npc" ? clampCodexQueueQuantity(entry.quantity ?? 1) : 1;
}

export function setQueueEntryQuantity(
  queue: QueuedCharacterEntry[],
  key: string,
  quantity: number,
): QueuedCharacterEntry[] {
  return queue.map((entry) =>
    entry.key === key && entry.selection.kind === "npc"
      ? { ...entry, quantity: clampCodexQueueQuantity(quantity) }
      : entry,
  );
}

/** Characters to create (sum of quantities), shown in the footer count and the add button. */
export function queueCharacterCount(queue: QueuedCharacterEntry[]): number {
  return queue.reduce((total, entry) => total + queueEntryQuantity(entry), 0);
}

/**
 * One selection per character to create, in queue order. Above 1, the copies are numbered after the Codex name
 * (« Gobelin 1 », « Gobelin 2 », …); with 1 the name is unchanged.
 */
export function expandQueueSelections(queue: QueuedCharacterEntry[]): CodexCreateSelection[] {
  return queue.flatMap((entry) => {
    const quantity = queueEntryQuantity(entry);
    if (quantity === 1) return [entry.selection];

    const baseName = characterDisplayName(entry.selection);
    return Array.from({ length: quantity }, (_, index) => {
      const firstname = baseName ? `${baseName} ${index + 1}` : `${index + 1}`;
      return { ...entry.selection, draft: { ...entry.selection.draft, firstname } } as CodexCreateSelection;
    });
  });
}
