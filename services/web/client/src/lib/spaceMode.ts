import type { ContextMode } from "@/store/slices/environmentSlice";

/**
 * Whether a mode change must be announced by the « Vous êtes maintenant dans l'espace … » toast: only an actual
 * change, in both directions.
 * @see FR-sidebar-navigation (Space change announcement)
 */
export function isSpaceChange(previous: ContextMode, next: ContextMode) {
  return previous !== next;
}
