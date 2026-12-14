/**
 * Thin project scrollbar for a vertical scroll area (docs/design.md §2.1.1 scrollbar tokens, §3.2).
 * Add it next to `overflow-y-auto`.
 */
export const SCROLLBAR_CLASS =
  "[&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:rounded-full [&::-webkit-scrollbar-track]:bg-scrollbar-track [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-scrollbar-thumb [&::-webkit-scrollbar-thumb]:hover:bg-scrollbar-thumb-hover";
