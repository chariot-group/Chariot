"use client";

import type { ReactNode } from "react";
import { CircleHelp } from "lucide-react";
import { cn } from "@/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

interface FieldHelpProps {
  /** Field label, shown as the popover title. */
  title: string;
  /** Accessible name of the « ? » button (e.g. « Aide : Classe d'armure »). */
  buttonLabel: string;
  /** Business explanation of the field. */
  description: ReactNode;
  /** Heading of the technical rules block. */
  rulesTitle?: string;
  /** Technical rules, one line each (required, range, length, format). */
  rules?: readonly string[];
  className?: string;
}

/**
 * « ? » help button of a form field: opens a popover on click, tap or keyboard (Enter / Space), the
 * same on every device. Escape or a click outside closes it and the focus goes back to the button
 * (Radix Popover). Never place it inside the `<label>` element.
 * @see FR-character-field-help
 */
export function FieldHelp({ title, buttonLabel, description, rulesTitle, rules = [], className }: FieldHelpProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          data-slot="field-help"
          className={cn(
            // Scales with the surrounding text (never under 20 px) and sits centred on the line when inline.
            "relative inline-flex size-[max(1.25rem,1.1em)] shrink-0 cursor-pointer items-center justify-center rounded-full align-middle text-muted-foreground",
            "hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            // Larger touch target without changing the layout.
            "after:absolute after:-inset-2 after:content-['']",
            className,
          )}
          aria-label={buttonLabel}>
          <CircleHelp
            className="size-[max(0.875rem,0.8em)]"
            aria-hidden="true"
          />
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="start"
        className="flex flex-col gap-2 text-sm">
        <p className="font-semibold">{title}</p>
        <div className="text-muted-foreground">{description}</div>
        {rules.length > 0 && (
          <div className="flex flex-col gap-1">
            {rulesTitle && <p className="text-xs font-semibold uppercase text-muted-foreground">{rulesTitle}</p>}
            <ul className="flex list-disc flex-col gap-0.5 pl-4 text-xs">
              {rules.map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </ul>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
