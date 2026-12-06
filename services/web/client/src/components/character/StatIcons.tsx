import { cn } from "@/lib/utils";

/**
 * Mastery and death-save pips drawn inline so they take the theme tokens
 * (same paths as `public/assets/mastery/*` and `public/assets/icons/*-circle.svg`).
 * Decorative: the level / state is given by the surrounding text.
 */

const CIRCLE = "M10 0C4.4871 0 0 4.48493 0 10C0 15.5151 4.48493 20 10 20C15.5151 20 20 15.5151 20 10C20 4.48493 15.5129 0 10 0Z";
const RING =
  "M9.99892 0C4.48541 0 0 4.48541 0 10.0011C0 15.5168 4.48541 20 9.99892 20C15.5124 20 20 15.5146 20 10.0011C20 4.48758 15.5124 0 9.99892 0ZM9.99892 18.4817C5.32263 18.4817 1.51827 14.6774 1.51827 10.0011C1.51827 5.3248 5.32263 1.51827 9.99892 1.51827C14.6752 1.51827 18.4817 5.32263 18.4817 10.0011C18.4817 14.6795 14.6752 18.4817 9.99892 18.4817Z";
const HALF =
  "M10.0011 0C4.48758 0 0 4.48541 0 10.0011C0 15.5168 4.48758 20 10.0011 20C15.5146 20 20 15.5146 20 10.0011C20 4.48758 15.5146 0 10.0011 0ZM10.0011 18.4817V1.51827C14.6774 1.51827 18.4817 5.32263 18.4817 10.0011C18.4817 14.6795 14.6774 18.4817 10.0011 18.4817Z";
const EXPERT_RING =
  "M10.001 0C4.48514 0 0 4.48527 0 10.0013C0 15.5174 4.48514 20.0006 10.001 20.0006C15.5169 20.0006 20 15.5153 20 10.0013C20 4.48732 15.5128 0 10.001 0ZM10.001 18.8217C5.13528 18.8217 1.17889 14.8652 1.17889 10.0013C1.17889 5.13748 5.13528 1.17893 10.001 1.17893C14.8668 1.17893 18.8211 5.13748 18.8211 10.0013C18.8211 14.8652 14.8647 18.8217 10.001 18.8217Z";
const EXPERT_DOT = "M16.5 10.0008C16.5 13.5833 13.585 16.5 10.0008 16.5C6.41668 16.5 3.5 13.585 3.5 10.0008C3.5 6.41668 6.41499 3.5 10.0008 3.5C13.5867 3.5 16.5 6.41499 16.5 10.0008Z";

interface PipProps {
  size?: number;
  className?: string;
}

function Pip({ paths, size = 20, className }: PipProps & { paths: string[] }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      focusable="false"
      // max-w-full: same as the <img> preflight, so pips shrink in narrow grids like the former assets
      className={cn("shrink-0 max-w-full", className)}>
      {paths.map((d) => (
        <path
          key={d}
          d={d}
          fill="currentColor"
        />
      ))}
    </svg>
  );
}

/** Mastery level: 0 none (ring), 1 half, 2 proficient (full, red on the Battle accent), 3 expert. */
export function MasteryIcon({ level, accentColor, ...props }: PipProps & { level: number; accentColor: string }) {
  switch (level) {
    case 1:
      return <Pip {...props} paths={[HALF]} className={cn("text-blue", props.className)} />;
    case 2:
      return <Pip {...props} paths={[CIRCLE]} className={cn(accentColor === "red" ? "text-red" : "text-blue", props.className)} />;
    case 3:
      return <Pip {...props} paths={[EXPERT_RING, EXPERT_DOT]} className={cn("text-blue", props.className)} />;
    default:
      return <Pip {...props} paths={[RING]} className={cn("text-white", props.className)} />;
  }
}

/** Death save pip: red when checked, neutral (`white` token) otherwise. */
export function DeathSavePip({ checked, ...props }: PipProps & { checked: boolean }) {
  return <Pip {...props} paths={[CIRCLE]} className={cn(checked ? "text-red" : "white", props.className)} />;
}
