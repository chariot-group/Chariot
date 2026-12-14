"use client";

import { Minus, Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { NumberInput } from "@/components/ui/number-input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RADIO_INPUT_CLASS } from "@/components/ui/radio";
import { getPath } from "@/lib/rulesetEngine/paths";
import { formatSignedBonus } from "@/utils/attack.utils";
import { cn } from "@/lib/utils";
import { BuilderFieldFrame, RequiredMention } from "@/components/characterBuilder/BuilderCard";
import { BuilderFieldMessages } from "@/components/characterBuilder/BuilderFieldMessages";
import { OPTION_CARD_BASE_CLASS, optionCardStateClass } from "@/components/characterBuilder/fields/optionCardState";
import { fieldMessageIds, hasError, type BuilderFieldProps } from "@/components/characterBuilder/builderFieldTypes";
import {
  allocationModifiers,
  allocationTotals,
  availableArrayValues,
  changeAllocationMethod,
  pointBuyCost,
  pointBuyRemaining,
  pointBuyStep,
  pointBuyValues,
  readAllocationAnswer,
  readAllocationConfig,
  setAllocationScore,
  standardArrayUse,
} from "@/lib/characterBuilder/abilityAllocation";
import type { AbilityAllocationMethod } from "@/lib/rulesetEngine/types";
import { builderFieldHelp } from "@/components/characterBuilder/BuilderFieldHelp";
import { CharacterFieldHelp } from "@/components/character/fieldHelp/CharacterFieldHelp";
import { abilityHelpId } from "@/lib/characterFieldHelp";

/** Value of the « — » item that clears a score (Radix forbids an empty item value). */
const NO_SCORE = "none";

const signed = (value: number) => (value > 0 ? `+${value}` : String(value));

/**
 * `abilityAllocation`: the methods as radio cards (three ways to set the base scores, each keeping its own scores), the
 * method explained from its config, then one table row per ability with the base score control, the bonus, the
 * total (`config.totals` → computed fields of the page) and the modifier (`config.modifiers` → ruleset formulas).
 * Point buy: budget gauge and − / + steppers with the cost of the next point; standard array: value chips showing what
 * is placed. No value is ever rolled. On a phone, abilities show their sheet abbreviation so the base score control
 * keeps about half the table width.
 * @see FR-ruleset-character-builder — Web builder UI (Fields: abilityAllocation), Seed (no virtual dice)
 */
export function AbilityAllocationField({
  field,
  evaluation,
  page,
  answer,
  issues,
  domId,
  onAnswer,
  entryLabel,
  embedded,
}: BuilderFieldProps) {
  const t = useTranslations("characterBuilder");
  // Sheet abbreviations (« FOR », « DEX »…), the ability names of the table on a phone.
  const tAbbr = useTranslations("characterDetail.player.general.abilitiesAbbr");
  const config = readAllocationConfig(field.config);
  const current = readAllocationAnswer(answer);
  const scores = current.scores ?? {};
  const methods = field.methods ?? [];
  const invalid = hasError(issues);
  const describedBy = fieldMessageIds(domId, issues, field.help);
  const remaining = current.method === "pointBuy" ? pointBuyRemaining(config.pointBuy, scores) : null;
  const buyValues = pointBuyValues(config.pointBuy);
  const totals = allocationTotals(config, page.fields);
  const modifiers = allocationModifiers(config, evaluation.formulas, scores);
  const showModifiers = Object.keys(config.modifiers).length > 0;
  const bonusPath = typeof field.config?.bonusPath === "string" ? field.config.bonusPath : undefined;
  const bonuses = bonusPath ? (getPath(evaluation.state, bonusPath) as Record<string, unknown> | undefined) : undefined;
  const headingId = `${domId}-title`;

  const methodHelp = () => {
    if (current.method === "pointBuy" && config.pointBuy) {
      const costs = buyValues
        .map((score) => t("pointCostPair", { score, cost: pointBuyCost(config.pointBuy, score) }))
        .join(", ");
      return `${t("methodHelp.pointBuy", {
        budget: config.pointBuy.budget ?? 0,
        min: buyValues[0] ?? config.pointBuy.min ?? 0,
        max: buyValues[buyValues.length - 1] ?? config.pointBuy.max ?? 0,
      })} ${t("methodHelp.pointBuyCosts", { costs })}`;
    }
    if (current.method === "standardArray" && config.standardArray) {
      return t("methodHelp.standardArray", { values: config.standardArray.join(", ") });
    }
    if (current.method === "roll" && config.roll?.dice) {
      return config.roll.dropLowest
        ? t("rollHelpDrop", { dice: config.roll.dice, drop: config.roll.dropLowest })
        : t("rollHelp", { dice: config.roll.dice });
    }
    return t("methodHelp.choose");
  };

  // « Incomplete » only flags the empty scores; any other error flags every score.
  const otherErrors = issues.some((issue) => issue.severity === "error" && issue.code !== "allocation-incomplete");

  const scoreControl = (ability: string, label: string) => {
    const id = `${domId}-${ability}`;
    const value = scores[ability];
    const scoreInvalid = invalid && (otherErrors || typeof value !== "number");
    if (current.method === "pointBuy" && config.pointBuy) {
      const step = pointBuyStep(config.pointBuy, value);
      const affordable = step.nextCost !== undefined && (remaining === null || remaining >= step.nextCost);
      return (
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <Button
            type="button"
            variant="secondary"
            size="icon-sm"
            aria-label={t("decreaseScore", { ability: label })}
            aria-describedby={describedBy}
            disabled={step.previous === undefined}
            onClick={() => onAnswer(setAllocationScore(current, ability, step.previous ?? null))}>
            <Minus aria-hidden="true" />
          </Button>
          <span
            id={id}
            className={cn("w-7 text-center text-base font-semibold text-white", scoreInvalid && "text-destructive")}>
            <span className="sr-only">{t("baseOf", { ability: label })} : </span>
            {typeof value === "number" ? value : "—"}
          </span>
          <Button
            type="button"
            variant="secondary"
            size="icon-sm"
            aria-label={t("increaseScore", { ability: label })}
            aria-describedby={describedBy}
            disabled={!affordable}
            onClick={() => onAnswer(setAllocationScore(current, ability, step.next ?? null))}>
            <Plus aria-hidden="true" />
          </Button>
          <span className="text-xs text-muted-foreground">
            {step.nextCost === undefined ? t("scoreAtMax") : t("nextPointCost", { cost: step.nextCost })}
            {" · "}
            {t("scoreCost", { cost: step.cost })}
          </span>
        </div>
      );
    }
    const selectValues =
      current.method === "standardArray" && config.standardArray
        ? availableArrayValues(config.standardArray, scores, ability)
        : null;
    if (selectValues) {
      return (
        <Select
          value={typeof value === "number" ? String(value) : NO_SCORE}
          onValueChange={(next) =>
            onAnswer(setAllocationScore(current, ability, next === NO_SCORE ? null : Number(next)))
          }>
          <SelectTrigger
            id={id}
            className="w-full min-w-0"
            aria-label={t("baseOf", { ability: label })}
            aria-invalid={scoreInvalid || undefined}
            aria-describedby={describedBy}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NO_SCORE}>—</SelectItem>
            {selectValues.map((score) => (
              <SelectItem
                key={score}
                value={String(score)}>
                {score}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );
    }
    return (
      <NumberInput
        id={id}
        inputMode="numeric"
        digitsOnly
        min={config.roll?.min}
        max={config.roll?.max}
        aria-label={t("baseOf", { ability: label })}
        aria-invalid={scoreInvalid || undefined}
        aria-describedby={describedBy}
        value={typeof value === "number" ? value : ""}
        onChange={(event) => {
          const parsed = event.target.value === "" ? null : Number(event.target.value);
          onAnswer(setAllocationScore(current, ability, Number.isFinite(parsed) ? parsed : null));
        }}
      />
    );
  };

  return (
    <BuilderFieldFrame
      embedded={embedded}
      headingId={headingId}
      titleHelp={builderFieldHelp(field)}
      title={
        <>
          {field.label}
          <RequiredMention
            required={field.required}
            label={t("required")}
          />
        </>
      }>
      <div className="flex min-w-0 flex-col gap-2">
        <p className="text-sm font-semibold text-white">{t("methodTitle")}</p>
        <p className="text-sm text-muted-foreground">{t("methodIntro")}</p>
        <div
          role="radiogroup"
          aria-label={t("methodTitle")}
          className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          {methods.map((method) => {
            const id = `${domId}-method-${method}`;
            const checked = current.method === method;
            return (
              <div
                key={method}
                className={cn(OPTION_CARD_BASE_CLASS, "flex items-center gap-2", optionCardStateClass({ checked }))}>
                <input
                  id={id}
                  type="radio"
                  name={`${domId}-method`}
                  checked={checked}
                  onChange={() => onAnswer(changeAllocationMethod(current, method as AbilityAllocationMethod, config))}
                  className={RADIO_INPUT_CLASS}
                />
                <label
                  htmlFor={id}
                  className="cursor-pointer text-sm font-medium text-white after:absolute after:inset-0 after:rounded-[13px] after:content-['']">
                  {t(`method.${method}`)}
                </label>
              </div>
            );
          })}
        </div>
      </div>
      <p className="text-sm text-muted-foreground">{methodHelp()}</p>
      {current.method === "pointBuy" && config.pointBuy?.budget !== undefined && remaining !== null ? (
        <PointBudget
          budget={config.pointBuy.budget}
          remaining={remaining}
          label={t("pointsGauge", {
            spent: config.pointBuy.budget - remaining,
            budget: config.pointBuy.budget,
            remaining,
          })}
        />
      ) : null}
      {current.method === "standardArray" && config.standardArray ? (
        <ul
          aria-label={t("arrayValues")}
          className="flex flex-wrap gap-2">
          {standardArrayUse(config.standardArray, scores).map(({ value, ability }, index) => (
            <li
              key={`${value}-${index}`}
              className={cn(
                "rounded-full border border-input bg-gray-middle-light px-3 py-0.5 text-sm font-semibold text-white",
                ability && "text-muted-foreground opacity-60",
              )}>
              <span className={cn(ability && "line-through")}>{value}</span>
              {ability ? (
                <span className="ml-1 text-xs font-normal">· {entryLabel(ability)}</span>
              ) : (
                <span className="sr-only"> ({t("arrayValueFree")})</span>
              )}
            </li>
          ))}
        </ul>
      ) : null}

      {current.method ? (
        <table className="w-full table-fixed text-sm">
          <caption className="sr-only">{field.label}</caption>
          <thead>
            <tr className="text-left text-xs uppercase tracking-wide text-muted-foreground">
              <th
                scope="col"
                className="w-[15%] pb-2 font-medium sm:w-[34%]">
                {/* « Carac. » on a phone (the full name overflowed onto « Base »), the full name for screen readers. */}
                <span
                  aria-hidden="true"
                  className="sm:hidden">
                  {t("abilityColumnShort")}
                </span>
                <span className="sr-only sm:not-sr-only">{t("abilityColumn")}</span>
              </th>
              <th
                scope="col"
                className="pb-2 font-medium">
                {t("baseColumn")}
              </th>
              <th
                scope="col"
                className="w-[13%] pb-2 text-center font-medium sm:w-[18%]">
                {t("bonusColumn")}
              </th>
              <th
                scope="col"
                className="w-[13%] pb-2 text-center font-medium sm:w-[18%]">
                {t("totalColumn")}
              </th>
              {showModifiers ? (
                <th
                  scope="col"
                  className="w-[13%] pb-2 text-center font-medium sm:w-[18%]">
                  {/* « Mod. » on a phone, the full name for screen readers. */}
                  <span
                    aria-hidden="true"
                    className="sm:hidden">
                    {t("modifierColumnShort")}
                  </span>
                  <span className="sr-only sm:not-sr-only">{t("modifierColumn")}</span>
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {config.abilities.map((ability) => {
              const label = entryLabel(ability);
              const base = scores[ability];
              const total = totals[ability];
              // The racial bonus shows before any base score is set: read from the state (`config.bonusPath`), else
              // total − base.
              const stateBonus = bonuses?.[ability];
              const bonus =
                typeof stateBonus === "number"
                  ? stateBonus
                  : typeof base === "number" && typeof total === "number"
                    ? total - base
                    : null;
              return (
                <tr
                  key={ability}
                  className="border-t border-border">
                  <th
                    scope="row"
                    className="py-2 pr-2 text-left font-medium text-white">
                    <span className="flex min-w-0 items-center gap-1">
                      {/* On a phone the sheet abbreviation leaves room for the base score control. */}
                      {tAbbr.has(ability) ? (
                        <>
                          <span
                            aria-hidden="true"
                            className="sm:hidden">
                            {tAbbr(ability)}
                          </span>
                          <span className="sr-only sm:not-sr-only sm:block sm:truncate">{label}</span>
                        </>
                      ) : (
                        <span className="block truncate">{label}</span>
                      )}
                      {/* Per-ability sheet help (FR-character-field-help). */}
                      {abilityHelpId(ability) ? (
                        <CharacterFieldHelp
                          field={abilityHelpId(ability)!}
                          label={label}
                        />
                      ) : null}
                    </span>
                  </th>
                  <td className="py-2 pr-2">{scoreControl(ability, label)}</td>
                  <td className="py-2 text-center text-muted-foreground">{bonus ? signed(bonus) : "—"}</td>
                  <td className="py-2 text-center text-lg font-semibold text-white">
                    {typeof total === "number" ? total : "—"}
                  </td>
                  {showModifiers ? (
                    <td className="py-2 text-center text-lg font-semibold text-white">
                      {typeof modifiers[ability] === "number" ? formatSignedBonus(modifiers[ability]) : "—"}
                    </td>
                  ) : null}
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : null}

      <BuilderFieldMessages
        domId={domId}
        help={field.help}
        issues={issues}
      />
    </BuilderFieldFrame>
  );
}

/** Point-buy budget gauge: points spent over the budget, red when over budget. */
function PointBudget({ budget, remaining, label }: { budget: number; remaining: number; label: string }) {
  const spent = budget - remaining;
  const ratio = budget > 0 ? Math.min(Math.max(spent / budget, 0), 1) : 0;
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <p
        aria-live="polite"
        className={cn("text-sm font-medium text-white", remaining < 0 && "text-destructive")}>
        {label}
      </p>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={budget}
        aria-valuenow={spent}
        className="h-2 w-full overflow-hidden rounded-full bg-gray-middle-light">
        <div
          className={cn("h-full rounded-full transition-[width]", remaining < 0 ? "bg-destructive" : "bg-primary")}
          style={{ width: `${ratio * 100}%` }}
        />
      </div>
    </div>
  );
}
