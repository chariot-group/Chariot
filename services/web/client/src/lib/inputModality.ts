/**
 * Last input modality, exposed as `data-input-modality` on `<html>` (FR-frontend-design, accessibility).
 * Chromium can match `:focus-visible` on a mouse click that follows any key press (closing a dialog
 * with Escape, typing in a field). Components whose focus ring must not show on click hide it under
 * `[data-input-modality=pointer]`; with no attribute (script not run yet) the ring stays visible.
 */
export type InputModality = "keyboard" | "pointer";

export const INPUT_MODALITY_ATTRIBUTE = "data-input-modality";

/** Modifier-only presses (Shift, Ctrl…) do not move focus: they keep the current modality. */
const MODIFIER_KEYS = new Set(["Shift", "Control", "Alt", "Meta", "CapsLock"]);

export function modalityFromKey(key: string): InputModality | null {
  return MODIFIER_KEYS.has(key) ? null : "keyboard";
}

export function applyInputModality(modality: InputModality, root: HTMLElement = document.documentElement): void {
  if (root.getAttribute(INPUT_MODALITY_ATTRIBUTE) !== modality) root.setAttribute(INPUT_MODALITY_ATTRIBUTE, modality);
}
