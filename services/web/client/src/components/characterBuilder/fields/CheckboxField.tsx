"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { BuilderCard } from "@/components/characterBuilder/BuilderCard";
import { BuilderFieldMessages } from "@/components/characterBuilder/BuilderFieldMessages";
import { fieldMessageIds, hasError, type BuilderFieldProps } from "@/components/characterBuilder/builderFieldTypes";
import { OPTION_CARD_BASE_CLASS, optionCardStateClass } from "@/components/characterBuilder/fields/optionCardState";
import { cn } from "@/lib/utils";

/**
 * `checkbox` field: a yes / no answer shown as a real labelled checkbox in an option card (e.g. « Multiclasser à ce
 * niveau »), the whole card toggling it; in a step card it is one row of the card, otherwise its own card.
 * @see FR-ruleset-character-builder — Multiclass in creation (Multiclasser à ce niveau), Web builder UI (Fields)
 */
export function CheckboxField({ field, issues, domId, onAnswer, embedded }: BuilderFieldProps) {
  const checked = field.value === true;
  const describedBy = fieldMessageIds(domId, issues, field.help);

  const body = (
    <div className="flex min-w-0 flex-col gap-2">
      <div className={cn(OPTION_CARD_BASE_CLASS, "flex items-center gap-2", optionCardStateClass({ checked }))}>
        <Checkbox
          id={domId}
          checked={checked}
          aria-describedby={describedBy}
          aria-invalid={hasError(issues) || undefined}
          onCheckedChange={(value) => onAnswer(value === true)}
        />
        {/* Stretched label: the whole card toggles the checkbox. */}
        <label
          htmlFor={domId}
          className="min-w-0 flex-1 cursor-pointer text-sm font-medium text-white after:absolute after:inset-0 after:rounded-[13px] after:content-['']">
          {field.label}
        </label>
      </div>
      <BuilderFieldMessages
        domId={domId}
        help={field.help}
        issues={issues}
      />
    </div>
  );

  if (embedded) return body;
  return (
    <BuilderCard
      headingId={`${domId}-title`}
      title={field.label}>
      {body}
    </BuilderCard>
  );
}
