import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

interface GeneralSectionCardProps {
  headingId: string;
  title: ReactNode;
  accentColor: string;
  className?: string;
  /** Extra classes for the heading (e.g. `truncate`). */
  headingClassName?: string;
  /** Heading level, so the card fits the page outline (default `h2`, sheet tabs). */
  headingLevel?: "h2" | "h3";
  /** Secondary line under the heading (e.g. « via Nain · choisis 2 »). */
  subtitle?: ReactNode;
  /** Ids describing the region (help, messages). */
  describedBy?: string;
  /** Control shown at the end of the heading line (e.g. an in-session edit button). */
  headerAction?: ReactNode;
  /** Help button shown right after the heading, outside it (FR-character-field-help). */
  titleHelp?: ReactNode;
  children: ReactNode;
}

/**
 * Card of the General tab bento grid: a region labelled by its own heading. It is a size
 * container, so inner lists lay out by card width (`@sm:`, `@xl:`…) rather than viewport width.
 * Also the section card of the character builder (docs/design.md §5.3.10).
 * @see FR-character-general-bento-layout
 */
export default function GeneralSectionCard({
  headingId,
  title,
  accentColor,
  className,
  headingClassName,
  headingLevel: Heading = "h2",
  subtitle,
  describedBy,
  headerAction,
  titleHelp,
  children,
}: GeneralSectionCardProps) {
  const headingElement = (
    <Heading
      id={headingId}
      className={cn("text-xl sm:text-2xl font-semibold", accentColor, headingClassName)}>
      {title}
    </Heading>
  );
  // A one-line (truncated) title keeps the help beside it; a wrapping title is inline so the help
  // follows its last word instead of being pushed to the far edge of the card.
  const truncated = headingClassName?.includes("truncate") ?? false;
  const heading = !titleHelp ? (
    headingElement
  ) : truncated ? (
    <div className="flex min-w-0 items-center gap-1.5">
      {headingElement}
      {titleHelp}
    </div>
  ) : (
    <div className="min-w-0 text-xl sm:text-2xl">
      <Heading
        id={headingId}
        className={cn("inline font-semibold", accentColor, headingClassName)}>
        {title}
      </Heading>{" "}
      {titleHelp}
    </div>
  );
  const titleBlock = subtitle ? (
    <div className="flex min-w-0 flex-col gap-1">
      {heading}
      <p className="text-sm text-muted-foreground">{subtitle}</p>
    </div>
  ) : (
    heading
  );

  return (
    <Card
      className={cn("@container min-w-0 gap-3 p-4 md:px-6", className)}
      role="region"
      aria-labelledby={headingId}
      aria-describedby={describedBy}>
      {headerAction ? (
        <div className="flex min-w-0 items-start justify-between gap-3">
          {titleBlock}
          {headerAction}
        </div>
      ) : (
        titleBlock
      )}
      {children}
    </Card>
  );
}
