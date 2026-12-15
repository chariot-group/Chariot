"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import QuickLinkService from "@/services/QuickLinkService";
import { QuickLink, CreateQuickLinkDto, UpdateQuickLinkDto } from "@/types/quickLink";
import { isQuickLinkVisibleIn } from "@/lib/quickLinkVisibility";
import { createLatestRequestGuard } from "@/lib/latestRequest";

export function useQuickLinks(campaignId?: string | null) {
  const [links, setLinks] = useState<QuickLink[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /**
   * Switching space while a list request is in flight must not let the older answer replace the list of the new
   * space (FR-sidebar-quick-links — Visibility): only the latest request applies.
   */
  const requests = useRef(createLatestRequestGuard()).current;

  const fetchLinks = useCallback(async () => {
    const request = requests.start();
    setLoading(true);
    setError(null);
    try {
      const data = await QuickLinkService.getQuickLinks(campaignId);
      if (requests.isLatest(request)) setLinks(data);
    } catch {
      if (requests.isLatest(request)) setError("Failed to load quick links");
    } finally {
      if (requests.isLatest(request)) setLoading(false);
    }
  }, [campaignId, requests]);

  useEffect(() => {
    void fetchLinks();
  }, [fetchLinks]);

  const addLink = useCallback(
    async (dto: CreateQuickLinkDto): Promise<boolean> => {
      try {
        const created = await QuickLinkService.createQuickLink(dto);
        setLinks((prev) => [...prev, created]);
        return true;
      } catch {
        return false;
      }
    },
    [],
  );

  const updateLink = useCallback(
    async (id: string, dto: UpdateQuickLinkDto): Promise<boolean> => {
      try {
        const updated = await QuickLinkService.updateQuickLink(id, dto);
        // A visibility change can take the link out of the current space.
        setLinks((prev) =>
          isQuickLinkVisibleIn(updated, campaignId)
            ? prev.map((l) => (l._id === id ? updated : l))
            : prev.filter((l) => l._id !== id),
        );
        return true;
      } catch {
        return false;
      }
    },
    [campaignId],
  );

  const removeLink = useCallback(async (id: string): Promise<boolean> => {
    try {
      await QuickLinkService.deleteQuickLink(id);
      setLinks((prev) => prev.filter((l) => l._id !== id));
      return true;
    } catch {
      return false;
    }
  }, []);

  return { links, loading, error, addLink, updateLink, removeLink, refresh: fetchLinks };
}
