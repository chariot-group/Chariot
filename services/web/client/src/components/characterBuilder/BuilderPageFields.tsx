"use client";

import { AbilityAllocationField } from "@/components/characterBuilder/fields/AbilityAllocationField";
import { AvatarField } from "@/components/characterBuilder/fields/AvatarField";
import { CheckboxField } from "@/components/characterBuilder/fields/CheckboxField";
import { MasteryListField } from "@/components/characterBuilder/fields/MasteryListField";
import { EntryOverviewField } from "@/components/characterBuilder/fields/EntryOverviewField";
import { LevelGainsField } from "@/components/characterBuilder/fields/LevelGainsField";
import { EntitySelectField } from "@/components/characterBuilder/fields/EntitySelectField";
import { GrantedChoicesField } from "@/components/characterBuilder/fields/GrantedChoicesField";
import { SpellSelectField } from "@/components/characterBuilder/fields/SpellSelectField";
import { SummaryField } from "@/components/characterBuilder/fields/SummaryField";
import { ValueField } from "@/components/characterBuilder/fields/ValueField";
import type { BuilderFieldProps } from "@/components/characterBuilder/builderFieldTypes";
import { builderCardHeadingId, builderFieldDomId } from "@/lib/characterBuilder/builderNavigation";
import { groupPageFields } from "@/lib/characterBuilder/pageLayout";
import { readFieldAnswer, setFieldAnswer, setGrantAnswer } from "@/lib/characterBuilder/builderAnswers";
import { BuilderCard, BuilderFieldRows } from "@/components/characterBuilder/BuilderCard";
import { SelectSlotsCard } from "@/components/characterBuilder/SelectSlotsCard";
import type {
  BuilderAnswers,
  BuilderEvaluation,
  EvaluatedField,
  EvaluatedPage,
  FieldType,
} from "@/lib/rulesetEngine/types";

const FIELD_COMPONENTS: Record<FieldType, (props: BuilderFieldProps) => React.ReactNode> = {
  entitySelect: EntitySelectField,
  multiSelect: EntitySelectField,
  grantedChoices: GrantedChoicesField,
  abilityAllocation: AbilityAllocationField,
  number: ValueField,
  text: ValueField,
  computed: ValueField,
  summary: SummaryField,
  spellSelect: SpellSelectField,
  entryOverview: EntryOverviewField,
  masteryList: MasteryListField,
  levelGains: LevelGainsField,
  avatar: AvatarField,
  checkbox: CheckboxField,
};

/**
 * Fields of the current builder page, each bound to its answer (per repeat index on a repeated page), laid out as
 * cards (docs/design.md §5.3).
 * @see FR-ruleset-character-builder — Web builder UI (Fields, Layout)
 */
export function BuilderPageFields({
  page,
  evaluation,
  answers,
  onAnswersChange,
  entryLabel,
  onGoToPage,
}: {
  page: EvaluatedPage;
  evaluation: BuilderEvaluation;
  answers: BuilderAnswers;
  onAnswersChange: (update: (answers: BuilderAnswers) => BuilderAnswers) => void;
  entryLabel: (key: string) => string;
  onGoToPage: (pageKey: string) => void;
}) {
  const renderField = (field: EvaluatedField, embedded: boolean) => {
    // A field type this client does not know (ruleset newer or older than the client) renders nothing.
    const Component = FIELD_COMPONENTS[field.type] as ((props: BuilderFieldProps) => React.ReactNode) | undefined;
    if (!Component) return null;
    const issues = evaluation.issues.filter(
      (issue) => issue.stepId === page.stepId && issue.index === page.index && issue.fieldId === field.id,
    );
    return (
      <Component
        key={`${page.key}-${field.id}`}
        field={field}
        page={page}
        evaluation={evaluation}
        answer={readFieldAnswer(answers, field.id, page.index)}
        issues={issues}
        domId={builderFieldDomId(page.key, field.id)}
        onAnswer={(value) =>
          onAnswersChange((current) =>
            setFieldAnswer(
              current,
              field.id,
              page.index,
              typeof value === "function" ? value(readFieldAnswer(current, field.id, page.index)) : value,
            ),
          )
        }
        onGrantAnswer={(grantId, keys) =>
          onAnswersChange((current) => setGrantAnswer(current, field.id, page.index, grantId, keys))
        }
        entryLabel={entryLabel}
        embedded={embedded}
        onGoToPage={onGoToPage}
        answers={answers}
      />
    );
  };

  return (
    <div className="flex min-w-0 flex-col gap-4">
      {groupPageFields(page).map(({ card, fields }) => {
        if (!card) return renderField(fields[0], false);
        const key = `${page.key}-card-${card.id}`;
        if (card.selectSlots?.length) {
          return (
            <SelectSlotsCard
              key={key}
              card={{ ...card, selectSlots: card.selectSlots }}
              fields={fields}
              page={page}
              evaluation={evaluation}
              answers={answers}
              onAnswersChange={onAnswersChange}
              renderField={renderField}
            />
          );
        }
        return (
          <BuilderCard
            key={key}
            headingId={builderCardHeadingId(page.key, card.id)}
            title={card.title}
            subtitle={card.description}>
            <div className="flex min-w-0 flex-col gap-4">
              <BuilderFieldRows
                fields={fields}
                renderField={renderField}
              />
            </div>
          </BuilderCard>
        );
      })}
    </div>
  );
}
