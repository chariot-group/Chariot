"use client";

import { cn } from "@/lib/utils";
import GeneralSectionCard from "@/components/character/tabContents/general/shared/GeneralSectionCard";
import { FIELD_WIDTH_CLASS, fieldRuns, fieldWidth } from "@/lib/characterBuilder/pageLayout";
import type { EvaluatedField } from "@/lib/rulesetEngine/types";

/** Accent of the builder card headings: the builder violet, readable as text (docs/design.md §2.1, §5.3.10). */
export const BUILDER_CARD_ACCENT_CLASS = "text-primary-light";

/**
 * Header aside (counter, reset, modify) centered on the first line of the heading, not on the heading + subtitle
 * block: a box exactly one heading line high (`h3` `text-xl sm:text-2xl`: 28 then 32px; `h4` `text-sm`: 20px), its
 * content centered inside; a taller button overflows evenly above and below without moving the heading.
 * @see docs/design.md §5.3.10
 */
const BUILDER_CARD_ASIDE_CLASS = "flex h-7 shrink-0 items-center text-sm sm:h-8";
const BUILDER_SECTION_ASIDE_CLASS = "flex h-5 shrink-0 items-center text-sm";

/**
 * Card of the character builder: the sheet section card (`GeneralSectionCard`, docs/design.md §5.3) labelled by its
 * own accent heading, with an optional secondary line (e.g. « via Nain ») and an aside (counter, reset, modify).
 * @see FR-ruleset-character-builder — Web builder UI (Layout)
 */
export function BuilderCard({
  headingId,
  title,
  subtitle,
  aside,
  describedBy,
  className,
  titleHelp,
  children,
}: {
  headingId: string;
  /** Help button after the title, outside the heading (FR-character-field-help). */
  titleHelp?: React.ReactNode;
  /** Ids of the help and messages of the card (field level). */
  describedBy?: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  aside?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <GeneralSectionCard
      headingId={headingId}
      headingLevel="h3"
      title={title}
      subtitle={subtitle}
      describedBy={describedBy}
      accentColor={BUILDER_CARD_ACCENT_CLASS}
      headerAction={aside ? <div className={BUILDER_CARD_ASIDE_CLASS}>{aside}</div> : undefined}
      titleHelp={titleHelp}
      className={className}>
      {children}
    </GeneralSectionCard>
  );
}

/**
 * Frame of a builder field: its own titled card, or a sub-section (smaller heading, no frame) when the field sits
 * in a step card grouping several fields.
 */
export function BuilderFieldFrame({
  embedded,
  headingId,
  title,
  subtitle,
  aside,
  describedBy,
  titleHelp,
  children,
}: {
  embedded: boolean;
  headingId: string;
  /** Help button after the title, outside the heading (FR-character-field-help). */
  titleHelp?: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  aside?: React.ReactNode;
  describedBy?: string;
  children: React.ReactNode;
}) {
  if (!embedded) {
    return (
      <BuilderCard
        headingId={headingId}
        title={title}
        subtitle={subtitle}
        aside={aside}
        describedBy={describedBy}
        titleHelp={titleHelp}>
        {children}
      </BuilderCard>
    );
  }
  return (
    <section
      aria-labelledby={headingId}
      aria-describedby={describedBy}
      className="flex min-w-0 flex-col gap-3">
      <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h4
            id={headingId}
            className={cn("text-sm font-medium text-white", titleHelp ? "inline" : undefined)}>
            {title}
          </h4>
          {titleHelp ? <> {titleHelp}</> : null}
          {subtitle ? <p className="text-xs text-muted-foreground">{subtitle}</p> : null}
        </div>
        {aside ? <div className={BUILDER_SECTION_ASIDE_CLASS}>{aside}</div> : null}
      </div>
      {children}
    </section>
  );
}

/** Screen-reader mention of a required field (no visual asterisk, like the other forms). */
export function RequiredMention({ required, label }: { required: boolean; label: string }) {
  return required ? <span className="sr-only"> ({label})</span> : null;
}

/**
 * Fields of a step card in rows of the same width (FR-ruleset-character-builder — Field widths), each rendered as a
 * sub-section of the card.
 */
export function BuilderFieldRows({
  fields,
  renderField,
}: {
  fields: EvaluatedField[];
  renderField: (field: EvaluatedField, embedded: boolean) => React.ReactNode;
}) {
  // A photo opening the card sits beside the short fields that follow it, like the sheet « Personnage » edit card
  // (docs/design.md §5.3.1): stacked on a phone, side by side from `sm`. Wider fields (choice lists, long texts) come
  // after, on the full card width, so a list is never squeezed next to the photo.
  if (fields.length > 1 && fields[0].type === "avatar") {
    const rest = fields.slice(1);
    const firstWide = rest.findIndex((field) => fieldWidth(field) !== "short");
    const beside = firstWide === -1 ? rest : rest.slice(0, firstWide);
    const below = firstWide === -1 ? [] : rest.slice(firstWide);
    return (
      <>
        <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-start">
          {/* Bounded width: the photo hint wraps instead of widening the column. */}
          <div className="min-w-0 shrink-0 sm:max-w-80">{renderField(fields[0], true)}</div>
          {beside.length ? (
            <div className="flex min-w-0 flex-1 flex-col gap-4">
              <BuilderFieldRows
                fields={beside}
                renderField={renderField}
              />
            </div>
          ) : null}
        </div>
        {below.length ? (
          <BuilderFieldRows
            fields={below}
            renderField={renderField}
          />
        ) : null}
      </>
    );
  }
  return fieldRuns(fields).map((run) => (
    <div
      key={run[0].id}
      className="flex min-w-0 flex-wrap gap-4">
      {run.map((field) => (
        <div
          key={field.id}
          className={FIELD_WIDTH_CLASS[fieldWidth(field)]}>
          {renderField(field, true)}
        </div>
      ))}
    </div>
  ));
}
