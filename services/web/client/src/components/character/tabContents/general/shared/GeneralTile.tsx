import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

interface GeneralTileProps {
  headingId: string;
  title: ReactNode;
  accentColor: string;
  className?: string;
  /** Help button shown right after the title, outside it (FR-character-field-help). */
  titleHelp?: ReactNode;
  children: ReactNode;
}

/**
 * Compact bento tile (read mode): label on top, value pushed to the bottom so stretched
 * tiles of one row stay aligned.
 * @see FR-character-general-bento-layout
 */
export default function GeneralTile({
  headingId,
  title,
  accentColor,
  className,
  titleHelp,
  children,
}: GeneralTileProps) {
  return (
    <Card
      className={cn("min-w-0 justify-between gap-2 p-4 md:px-6", className)}
      role="region"
      aria-labelledby={headingId}>
      <div className="min-w-0 text-base leading-tight wrap-break-word sm:text-lg">
        <h2
          id={headingId}
          className={cn("inline font-semibold", accentColor)}>
          {title}
        </h2>{" "}
        {titleHelp}
      </div>
      <div className="min-w-0 wrap-break-word">{children}</div>
    </Card>
  );
}
