"use client";

import Image from "next/image";
import { Info } from "lucide-react";
import { useTranslations } from "next-intl";
import { SKILL_ICONS } from "@/components/character/skillIcons";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type { ResolvedEntry } from "@/lib/rulesetEngine/types";
import { getIconForValue } from "@/utils/global.utils";

/** Sheet color of the skills (General tab) for the mastery pastille. */
const SKILL_ACCENT = "blue";
/** Sheet pastille size, and the inner pastille of a chosen skill (ring included, same proportions as the expertise icon). */
const PASTILLE_SIZE = 20;
const CHOSEN_PASTILLE_SIZE = 13;

/**
 * Radio or checkbox list of catalog options. The whole option card is clickable and hoverable (stretched label);
 * the description opens on demand in a popover (ⓘ) so no card ever changes size. Native radios keep the arrow-key
 * navigation of a radio group.
 * With `mastery` (skill choices), each card looks like a sheet skill: icon, label and the pastille of the `mastery`
 * level (blue) instead of the control, which stays a visually hidden native input; like a mastered sheet skill, a
 * chosen one is in italics with a ringed pastille, its card keeping the neutral look.
 * @see FR-ruleset-character-builder — Web builder UI (Fields, Layout, Accessibility, Skill choices)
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
  onChange: (key: string, checked: boolean) => void;
}) {
  const t = useTranslations("characterBuilder");
  if (!options.length) return <p className="text-sm text-muted-foreground">{t("noOption")}</p>;
  return (
    <div
      role={multiple ? "group" : "radiogroup"}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      aria-invalid={invalid || undefined}>
      <ul className="grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-3">
        {options.map((option) => {
          const id = `${name}-${option.key}`;
          const checked = selected.includes(option.key);
          return (
            <li
              key={option.key}
              className={cn(
                "relative flex min-w-0 flex-col gap-1 rounded-[13px] border border-input bg-gray-middle-light px-3 py-2 transition-colors has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-ring has-[button[role=checkbox]:focus-visible]:ring-2 has-[button[role=checkbox]:focus-visible]:ring-ring",
                // Skill cards behave like the sheet skills: a light hover, the selection shown by the pastille only.
                mastery !== undefined ? "hover:bg-gray/50" : "hover:bg-gray hover:border-ring",
                checked && mastery === undefined && "border-primary-light bg-primary/15",
              )}>
              <div className="flex min-w-0 items-center gap-3">
                {mastery !== undefined ? (
                  <input
                    id={id}
                    type={multiple ? "checkbox" : "radio"}
                    name={name}
                    value={option.key}
                    checked={checked}
                    onChange={(event) => onChange(option.key, multiple ? event.target.checked : true)}
                    className="peer sr-only"
                  />
                ) : multiple ? (
                  <Checkbox
                    id={id}
                    checked={checked}
                    onCheckedChange={(value) => onChange(option.key, value === true)}
                  />
                ) : (
                  <input
                    id={id}
                    type="radio"
                    name={name}
                    value={option.key}
                    checked={checked}
                    onChange={() => onChange(option.key, true)}
                    className="size-4 shrink-0 cursor-pointer accent-[var(--primary-light)] focus-visible:outline-none"
                  />
                )}
                {mastery !== undefined ? <SkillIcon sheetKey={option.data.sheetKey} /> : null}
                {/* Stretched label: the whole card toggles the option. */}
                <label
                  htmlFor={id}
                  className={cn(
                    "min-w-0 flex-1 cursor-pointer break-words text-sm font-medium text-white after:absolute after:inset-0 after:rounded-[13px] after:content-['']",
                    checked && mastery !== undefined && "italic",
                  )}>
                  {option.label}
                </label>
                {option.description ? (
                  <OptionDetails
                    label={option.label}
                    description={option.description}
                    buttonLabel={`${t("details")} : ${option.label}`}
                  />
                ) : null}
                {mastery !== undefined ? (
                  // Every offered skill would be mastered: its pastille shows that level. A chosen one is ringed within
                  // the same 20 px as the sheet pastilles (thin ring, smaller inner pastille, like the expertise icon).
                  <span
                    className={cn(
                      "flex size-5 shrink-0 items-center justify-center rounded-full",
                      checked && "border border-blue",
                    )}>
                    <Image
                      src={getIconForValue(mastery, SKILL_ACCENT)}
                      alt=""
                      width={checked ? CHOSEN_PASTILLE_SIZE : PASTILLE_SIZE}
                      height={checked ? CHOSEN_PASTILLE_SIZE : PASTILLE_SIZE}
                      aria-hidden="true"
                      data-mastery={mastery}
                    />
                  </span>
                ) : null}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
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
  buttonLabel,
}: {
  label: string;
  description: string;
  buttonLabel: string;
}) {
  return (
    <Popover>
      <PopoverTrigger
        type="button"
        aria-label={buttonLabel}
        className="relative z-10 -my-1 flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <Info
          className="size-4"
          aria-hidden="true"
        />
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="flex max-h-[min(24rem,60dvh)] w-80 flex-col gap-1 overflow-y-auto">
        <p className="text-sm font-semibold text-white">{label}</p>
        <p className="whitespace-pre-wrap wrap-break-word text-sm text-muted-foreground">{description}</p>
      </PopoverContent>
    </Popover>
  );
}
