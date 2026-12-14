/**
 * State classes of a builder option or method card (radio / checkbox card), docs/design.md §5.3.10.
 * - Rest: `bg-gray-middle-light`, neutral border.
 * - Hover (not chosen): `bg-gray` only, the border never changes (the light `ring` gray is kept for the keyboard focus).
 * - Chosen: `bg-primary/15` + `border-primary-light`, kept on hover (slightly stronger tint), never replaced by the gray.
 * - Disabled: dimmed, no hover feedback, a chosen (locked) card keeps its violet.
 * @see FR-ruleset-character-builder — Web builder UI (Layout)
 */
export const OPTION_CARD_BASE_CLASS =
  "relative rounded-[13px] border border-input bg-gray-middle-light px-3 py-2 transition-colors has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-ring";

export function optionCardStateClass({ checked, disabled = false }: { checked: boolean; disabled?: boolean }): string {
  const state = checked ? "border-primary-light bg-primary/15" : "";
  const hover = disabled ? "opacity-60" : checked ? "hover:bg-primary/20" : "hover:bg-gray";
  return [state, hover].filter(Boolean).join(" ");
}
