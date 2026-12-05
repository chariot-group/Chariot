"use client";

import { BuilderCard, BuilderFieldRows } from "@/components/characterBuilder/BuilderCard";
import { BuilderResetButton } from "@/components/characterBuilder/BuilderResetButton";
import { BuilderFieldMessages } from "@/components/characterBuilder/BuilderFieldMessages";
import { BuilderOptionList } from "@/components/characterBuilder/fields/BuilderOptionList";
import { hasError } from "@/components/characterBuilder/builderFieldTypes";
import { builderCardHeadingId, builderFieldDomId } from "@/lib/characterBuilder/builderNavigation";
import {
  checkSlotOption,
  clearSlotOptions,
  slotKeys,
  slotOptions,
  uncheckSlotOption,
} from "@/lib/characterBuilder/selectSlots";
import type {
  BuilderAnswers,
  BuilderEvaluation,
  EvaluatedCard,
  EvaluatedField,
  EvaluatedPage,
} from "@/lib/rulesetEngine/types";

/**
 * Step card with `selectSlots`: the slot selects as one checkbox list (at most one option per slot, filled in slot
 * order: the first checked is the starting class), then on one row the fields of each filled slot, labelled with the
 * chosen option (number of levels of each class), followed by the other card fields (total level).
 * @see FR-ruleset-character-builder — Multiclass in creation
 */
export function SelectSlotsCard({
  card,
  fields,
  page,
  evaluation,
  answers,
  onAnswersChange,
  renderField,
}: {
  card: EvaluatedCard & { selectSlots: NonNullable<EvaluatedCard["selectSlots"]> };
  fields: EvaluatedField[];
  page: EvaluatedPage;
  evaluation: BuilderEvaluation;
  answers: BuilderAnswers;
  onAnswersChange: (update: (answers: BuilderAnswers) => BuilderAnswers) => void;
  renderField: (field: EvaluatedField, embedded: boolean) => React.ReactNode;
}) {
  const slots = card.selectSlots;
  const fieldById = new Map(fields.map((field) => [field.id, field]));
  const headingId = builderCardHeadingId(page.key, card.id);
  const listDomId = builderFieldDomId(page.key, slots[0].select);
  const keys = slotKeys(answers, slots, page.index);
  const options = slotOptions(slots.map((slot) => fieldById.get(slot.select)?.options ?? []));
  const slotFieldIds = new Set(slots.flatMap((slot) => [slot.select, ...slot.fields]));
  const otherFields = fields.filter((field) => !slotFieldIds.has(field.id));
  const issues = evaluation.issues.filter(
    (issue) =>
      issue.stepId === page.stepId && issue.index === page.index && slots.some((slot) => slot.select === issue.fieldId),
  );
  const labelOf = (key: string) => options.find((option) => option.key === key)?.label ?? key;
  // Fields of the checked options, in slot order (starting class first), labelled with the option chosen
  // (« Guerrier », « Roublard »): on one row with the other card fields (total level).
  const levelFields = slots.flatMap((slot, position) => {
    const key = keys[position];
    if (!key) return [];
    return slot.fields.flatMap((fieldId) => {
      const field = fieldById.get(fieldId);
      if (!field) return [];
      return [{ ...field, label: slot.fields.length > 1 ? `${labelOf(key)} · ${field.label}` : labelOf(key) }];
    });
  });

  return (
    <BuilderCard
      headingId={headingId}
      title={card.title}
      subtitle={card.description}
      aside={
        <BuilderResetButton
          title={card.title}
          canReset={keys.some((key) => key !== undefined)}
          onReset={() => onAnswersChange((current) => clearSlotOptions(current, slots, page.index))}
        />
      }>
      <div className="flex min-w-0 flex-col gap-4">
        <div className="flex min-w-0 flex-col gap-2">
          <BuilderOptionList
            name={listDomId}
            options={options}
            selected={keys.filter((key): key is string => key !== undefined)}
            multiple
            maxSelected={slots.length}
            labelledBy={headingId}
            describedBy={issues.length ? `${listDomId}-messages` : undefined}
            invalid={hasError(issues)}
            onChange={(key, checked) =>
              onAnswersChange((current) =>
                checked
                  ? checkSlotOption(current, slots, key, page.index)
                  : uncheckSlotOption(current, slots, key, page.index),
              )
            }
          />
          <BuilderFieldMessages
            domId={listDomId}
            issues={issues}
          />
        </div>
        <BuilderFieldRows
          fields={[...levelFields, ...otherFields]}
          renderField={renderField}
        />
      </div>
    </BuilderCard>
  );
}
