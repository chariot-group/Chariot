import type { ContextMode } from "@/store/slices/environmentSlice";

/**
 * Space (Player / GM) of a route that can only belong to one space, or null for a neutral route that keeps the
 * current mode. `/campaigns/...` is GM; `/characters/{id}` is the Player space, unless it carries `sessionCode`
 * (session view of a player's sheet by the GM).
 * @see FR-sidebar-navigation (Space-owned routes)
 */
export function resolveSpaceFromRoute(
  pathname: string | null | undefined,
  hasSessionCode: boolean,
): ContextMode | null {
  const [, section, id] = (pathname ?? "").split("/").filter(Boolean);
  if (section === "campaigns" && id) return "gm";
  if (section === "characters" && id && id !== "new" && !hasSessionCode) return "player";
  return null;
}

/**
 * Mode to set when the route changes, or null to keep the current one (neutral route, already in that space, or the
 * route did not change: a switch made with the space buttons is kept until its navigation lands).
 * @see FR-sidebar-navigation (Space-owned routes)
 */
export function resolveSpaceToApply(
  pathname: string | null | undefined,
  hasSessionCode: boolean,
  current: ContextMode,
  routeChanged: boolean,
): ContextMode | null {
  if (!routeChanged) return null;
  const space = resolveSpaceFromRoute(pathname, hasSessionCode);
  return space && space !== current ? space : null;
}

/**
 * Whether a mode change must be announced by the « Vous êtes maintenant dans l'espace … » toast: only an actual
 * change, in both directions.
 * @see FR-sidebar-navigation (Space change announcement)
 */
export function isSpaceChange(previous: ContextMode, next: ContextMode) {
  return previous !== next;
}
