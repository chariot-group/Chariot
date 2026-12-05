"use client";

import { Fragment } from "react";
import Image from "next/image";
import { Info, TriangleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { SKILL_ICONS } from "@/components/character/skillIcons";
import { EntryFactCells } from "@/components/characterBuilder/fields/EntryFactCells";
import { OPTION_CARD_BASE_CLASS, optionCardStateClass } from "@/components/characterBuilder/fields/optionCardState";
import { buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { RADIO_INPUT_CLASS } from "@/components/ui/radio";
import { cn } from "@/lib/utils";
import type { EntryFact, ResolvedEntry } from "@/lib/rulesetEngine/types";
import { getIconForValue } from "@/utils/global.utils";

/** Sheet color of the skills (General tab) for the mastery pastille. */
const SKILL_ACCENT = "blue";

/**
 * Radio or checkbox list of catalog options. The whole option card is clickable and hoverable (stretched label);
 * the description opens on demand in a popover (ⓘ) so no card ever changes size. Native radios keep the arrow-key
 * navigation of a radio group.
 * With `mastery` (skill choices), each card looks like a sheet skill: icon, label and the sheet pastille instead of the
 * control, which stays a visually hidden native input: an empty circle until chosen (not mastered yet), then the
 * `mastery` level (blue) with the label in italics, like a mastered sheet skill. Order: icon · label · pastille · ⓘ
 * (the state next to the name, the ⓘ always last).
 * An option already `acquired` from another source (a known language, a mastered skill) is shown chosen and locked,
 * with its source, so it cannot be picked twice. An option not advised (`warning`) stays selectable and shows why.
 * An option `summary` (computed for the character, e.g. « 1d8 + 3 · Tranchant · +5 au toucher », « 14 (+2) → 16 (+3) »)
 * is shown under its label; its arrow is read « passe à » by screen readers.
 * Options with a `section` (parent entry, e.g. tool categories) are grouped under sub-headings when there are two
 * sections or more.
 * @see FR-ruleset-character-builder — Web builder UI (Fields, Layout, Accessibility, Skill choices, Option sections)
 */
export function BuilderOptionList({
  name,
  options,
  selected,
  multiple,
  labelledBy,
  describedBy,
  invalid,
  mastery,
  acquired,
  maxSelected,
  columns,
  onChange,
}: {
  name: string;
  options: ResolvedEntry[];
  selected: readonly string[];
  multiple: boolean;
  labelledBy?: string;
  describedBy?: string;
  invalid?: boolean;
  /** Mastery level given by a chosen skill (2 proficiency, 3 expertise): shows the sheet pastilles. */
  mastery?: number;
  /** Options already acquired from another source: option key → source labels (shown chosen, locked). */
  acquired?: Record<string, string[]>;
  /**
   * Fixed number of columns from `md` (ruleset `config.columns`, e.g. 3 for the alignment table), one column below.
   * Without it the options wrap on up to three columns.
   */
  columns?: number;
  /** Imposed count of a multiple choice: once reached, the other options are disabled (unchecking stays possible). */
  maxSelected?: number;
  onChange: (key: string, checked: boolean) => void;
}) {
  const t = useTranslations("characterBuilder");
  if (!options.length) return <p className="text-sm text-muted-foreground">{t("noOption")}</p>;
  const full = multiple && maxSelected !== undefined && selected.length >= maxSelected;
  const sections = optionSections(options);
  const gridClass = (columns && FIXED_GRID_CLASS[columns]) || OPTION_GRID_CLASS;
  return (
    <div
      role={multiple ? "group" : "radiogroup"}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      aria-invalid={invalid || undefined}>
      {sections.length > 1 ? (
        <div className="flex flex-col gap-4">
          {sections.map((section, index) => {
            const headingId = `${name}-section-${index}`;
            return (
              <div
                key={section.label ?? `${name}-other`}
                role={section.label ? "group" : undefined}
                aria-labelledby={section.label ? headingId : undefined}
                className="flex flex-col gap-2">
                {section.label ? (
                  <p
                    id={headingId}
                    className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {section.label}
                  </p>
                ) : null}
                <ul className={gridClass}>{section.options.map(renderOption)}</ul>
              </div>
            );
          })}
        </div>
      ) : (
        <ul className={gridClass}>{options.map(renderOption)}</ul>
      )}
    </div>
  );

  function renderOption(option: ResolvedEntry) {
    const id = `${name}-${option.key}`;
    const acquiredBy = acquired?.[option.key];
    const locked = Boolean(acquiredBy?.length);
    const checked = locked || selected.includes(option.key);
    // A locked radio stays out of the choice group: a radio group keeps one checked input only, so sharing the
    // name would uncheck the real choice.
    const groupName = locked ? `${name}-acquired-${option.key}` : name;
    // Count reached: the options not chosen are disabled until one is unchecked. An option the rules do not
    // allow (`option.disabled`) is never selectable.
    const disabled = locked || Boolean(option.disabled) || (full && !checked);
    return (
      <li
        key={option.key}
        className={cn(
          // Content vertically centered even when the grid row stretches the card (taller neighbor).
          OPTION_CARD_BASE_CLASS,
          "flex min-w-0 flex-col justify-center gap-1 has-[button[role=checkbox]:focus-visible]:ring-2 has-[button[role=checkbox]:focus-visible]:ring-ring",
          // Skill cards behave like the sheet skills: a light hover, the selection shown by the pastille only.
          mastery !== undefined
            ? disabled
              ? "opacity-60"
              : "hover:bg-gray/50"
            : optionCardStateClass({ checked, disabled }),
        )}>
        <div className="flex min-w-0 items-center gap-3">
          {mastery !== undefined ? (
            <input
              id={id}
              type={multiple ? "checkbox" : "radio"}
              name={groupName}
              value={option.key}
              checked={checked}
              disabled={disabled}
              onChange={(event) => onChange(option.key, multiple ? event.target.checked : true)}
              className="peer sr-only"
            />
          ) : multiple ? (
            <Checkbox
              id={id}
              checked={checked}
              disabled={disabled}
              onCheckedChange={(value) => onChange(option.key, value === true)}
            />
          ) : (
            <input
              id={id}
              type="radio"
              name={groupName}
              value={option.key}
              checked={checked}
              disabled={disabled}
              onChange={() => onChange(option.key, true)}
              className={RADIO_INPUT_CLASS}
            />
          )}
          {mastery !== undefined ? <SkillIcon sheetKey={option.data.sheetKey} /> : null}
          {/* Stretched label: the whole card toggles the option. */}
          <label
            htmlFor={id}
            className={cn(
              "min-w-0 flex-1 cursor-pointer break-words text-sm font-medium text-white after:absolute after:inset-0 after:rounded-[13px] after:content-['']",
              checked && mastery !== undefined && "italic",
              disabled && "cursor-not-allowed",
            )}>
            {option.label}
            {locked ? (
              <span className="block text-xs font-normal not-italic text-muted-foreground">
                {t("alreadyAcquired", { sources: acquiredBy!.join(", ") })}
              </span>
            ) : null}
            {option.warning && !option.disabledReason ? (
              // Selectable but not advised (multiclass prerequisite): a warning, never color only.
              <span className="flex items-start gap-1 text-xs font-normal not-italic text-yellow">
                <TriangleAlert
                  className="mt-0.5 size-3 shrink-0"
                  aria-hidden="true"
                />
                <span>
                  <span className="sr-only">{t("warning")} : </span>
                  {option.warning}
                </span>
              </span>
            ) : (option.disabledReason ?? option.hint) ? (
              <span className="block text-xs font-normal not-italic text-muted-foreground">
                {option.disabledReason ?? option.hint}
              </span>
            ) : null}
            {option.summary ? (
              // Computed for the character (weapon damage and attack), part of the option name for screen readers.
              <span className="block text-xs font-normal not-italic tabular-nums text-muted-foreground">
                {option.summary.split(" → ").map((part, index) =>
                  index === 0 ? (
                    part
                  ) : (
                    <Fragment key={index}>
                      {/* « 14 (+2) → 16 (+3) »: the arrow is read « passe à », never « flèche droite ». */}
                      <span aria-hidden="true"> → </span>
                      <span className="sr-only"> {t("summaryArrow")} </span>
                      {part}
                    </Fragment>
                  ),
                )}
              </span>
            ) : null}
          </label>
          {mastery !== undefined ? (
            // Not mastered until chosen: empty circle, then the level the grant gives (sheet pastilles).
            <Image
              src={getIconForValue(checked ? mastery : 0, SKILL_ACCENT)}
              alt=""
              width={20}
              height={20}
              className="shrink-0"
              aria-hidden="true"
              data-mastery={checked ? mastery : 0}
            />
          ) : null}
          {option.description || option.facts?.length ? (
            <OptionDetails
              label={option.label}
              description={option.description}
              facts={option.facts}
              buttonLabel={`${t("details")} : ${option.label}`}
            />
          ) : null}
        </div>
      </li>
    );
  }
}

const OPTION_GRID_CLASS = "grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-3";

/** Fixed option grids (`config.columns`): a list on a phone, then exactly n columns from `md`, in option order. */
const FIXED_GRID_CLASS: Record<number, string> = {
  2: "grid grid-cols-1 gap-2 md:grid-cols-2",
  3: "grid grid-cols-1 gap-2 md:grid-cols-3",
};

/**
 * Options grouped by `section` (label of their parent entry), sections in the order of their first option; options
 * without section come last, untitled. @see FR-ruleset-character-builder — Option sections
 */
export type OptionSection = { label?: string; options: ResolvedEntry[] };

export function optionSections(options: readonly ResolvedEntry[]): OptionSection[] {
  const titled = new Map<string, ResolvedEntry[]>();
  const other: ResolvedEntry[] = [];
  for (const option of options) {
    if (!option.section) other.push(option);
    else if (titled.has(option.section)) titled.get(option.section)!.push(option);
    else titled.set(option.section, [option]);
  }
  const sections: OptionSection[] = [...titled].map(([label, list]) => ({ label, options: list }));
  return other.length ? [...sections, { options: other }] : sections;
}

function SkillIcon({ sheetKey }: { sheetKey: unknown }) {
  const Icon = typeof sheetKey === "string" ? SKILL_ICONS[sheetKey] : undefined;
  return Icon ? (
    <Icon
      className="size-4 shrink-0 text-white/60"
      aria-hidden="true"
    />
  ) : null;
}

/**
 * ⓘ of an option: its description in a popover anchored to the card. It sits above the stretched label, so it never
 * toggles the option; Escape or a click outside closes it and gives the focus back to the button.
 */
function OptionDetails({
  label,
  description,
  facts,
  buttonLabel,
}: {
  label: string;
  description?: string;
  facts?: EntryFact[];
  buttonLabel: string;
}) {
  return (
    <Popover>
      <PopoverTrigger
        type="button"
        aria-label={buttonLabel}
        className={buttonVariants({
          variant: "ghost",
          size: "icon-sm",
          className: "relative z-10 -my-1 rounded-full text-muted-foreground",
        })}>
        <Info aria-hidden="true" />
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="flex max-h-[min(28rem,70dvh)] w-96 max-w-[min(24rem,calc(100vw-2rem))] flex-col gap-1 overflow-y-auto">
        <p className="text-sm font-semibold text-white">{label}</p>
        {description ? (
          <p className="whitespace-pre-wrap wrap-break-word text-sm text-muted-foreground">{description}</p>
        ) : null}
        {facts?.length ? (
          <EntryFactCells
            facts={facts}
            className="mt-2 border-t border-border pt-2"
          />
        ) : null}
      </PopoverContent>
    </Popover>
  );
}
