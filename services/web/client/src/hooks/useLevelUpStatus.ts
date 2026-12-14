"use client";

import { useCallback, useEffect, useState } from "react";
import levelUpService, { type LevelUpStatus } from "@/services/LevelUpService";

/**
 * Level-up status of a character for its owner (stored answers, availability, draft). Not loaded when `enabled` is
 * false (NPC, foreign sheet), so the draft never reaches anyone else.
 * @see FR-character-level-up-draft — Entry point
 */
export function useLevelUpStatus(characterId: string, enabled: boolean) {
  const [status, setStatus] = useState<LevelUpStatus | null>(null);
  const [error, setError] = useState(false);
  const [token, setToken] = useState(0);

  useEffect(() => {
    if (!enabled) {
      setStatus(null);
      return;
    }
    let cancelled = false;
    setError(false);
    levelUpService
      .getStatus(characterId)
      .then((next) => !cancelled && setStatus(next))
      .catch(() => !cancelled && setError(true));
    return () => {
      cancelled = true;
    };
  }, [characterId, enabled, token]);

  const reload = useCallback(() => setToken((value) => value + 1), []);
  return { status, error, reload };
}
