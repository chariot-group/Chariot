"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useStore } from "react-redux";
import type { RootState } from "@/store";
import { useAppDispatch } from "@/store/hooks";
import { selectContextMode, setContextMode } from "@/store/slices/environmentSlice";
import { clearSelectedCampaign } from "@/store/slices/campaignContextSlice";
import { resolveSpaceToApply } from "@/lib/spaceMode";

/**
 * Sets the Player / GM mode from a space-owned route (campaign route → GM, player sheet outside a session → Player),
 * on links, browser back / forward, deep links and reloads, so a sheet never shows under the other space's sidebar.
 * Neutral routes keep the mode. No toast: the mode follows the page the user went back to.
 * Runs on route changes only: a switch made with the space buttons is kept until its navigation lands.
 * The campaign id itself is synced by `CampaignContextUrlSync`.
 * @see FR-sidebar-navigation (Space-owned routes)
 */
export default function SpaceRouteSync() {
  const pathname = usePathname();
  const hasSessionCode = useSearchParams().has("sessionCode");
  const store = useStore<RootState>();
  const dispatch = useAppDispatch();
  const lastRouteRef = useRef<string | null>(null);

  useEffect(() => {
    const route = `${pathname}|${hasSessionCode}`;
    const routeChanged = lastRouteRef.current !== route;
    lastRouteRef.current = route;

    const space = resolveSpaceToApply(pathname, hasSessionCode, selectContextMode(store.getState()), routeChanged);
    if (!space) return;
    dispatch(setContextMode(space));
    if (space === "player") dispatch(clearSelectedCampaign());
  }, [dispatch, hasSessionCode, pathname, store]);

  return null;
}
