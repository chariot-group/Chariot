/**
 * Native radio input styled like the Chariot checkbox (`components/ui/checkbox.tsx`): same size, border and primary
 * fill, a ring with a dark center when checked. A native input keeps the arrow-key navigation of a radio group; the
 * focus ring is drawn by the option card around it (`has-[input:focus-visible]`).
 */
export const RADIO_INPUT_CLASS =
  "size-4 shrink-0 cursor-pointer appearance-none rounded-full border border-input shadow-xs transition-[border-width,border-color] outline-none dark:bg-input/30 checked:border-[5px] checked:border-primary focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50";
