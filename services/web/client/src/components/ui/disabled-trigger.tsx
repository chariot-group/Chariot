"use client";

import * as React from "react";

import { cn } from "@/lib/utils";

type DisabledTriggerProps = React.ComponentProps<"span"> & {
  /** False while the wrapped control is enabled: the wrapper then adds no tab stop. */
  disabled?: boolean;
  /** Accessible name of the wrapped control, announced when the wrapper takes focus. */
  label: string;
};

/**
 * Tooltip trigger around a disabled control (FR-tooltip-accessibility): a disabled button cannot take focus, so the
 * wrapper does, and the tooltip explaining why opens for keyboard users too.
 */
export function DisabledTrigger({ disabled = true, label, className, ...props }: DisabledTriggerProps) {
  return (
    <span
      {...(disabled ? { tabIndex: 0, role: "group", "aria-label": label } : {})}
      className={cn(
        "inline-flex",
        disabled &&
          "cursor-not-allowed rounded-[13px] outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        className,
      )}
      {...props}
    />
  );
}
