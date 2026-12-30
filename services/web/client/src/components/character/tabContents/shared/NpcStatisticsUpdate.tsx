import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import Image from "next/image";

import ShieldIcon from "@public/assets/icons/shield-icon.svg";
import RunningIcon from "@public/assets/icons/running-icon.svg";
import { Bird, Dices, Mountain, RulerIcon, Shovel, Waves } from "lucide-react";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Controller, UseFormReturn, FieldValues } from "react-hook-form";
import { Field, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NumberInput } from "@/components/ui/number-input";
import { StoredUnitNumberInput } from "@/components/ui/stored-unit-number-input";
import { QuickNumberCalculator } from "@/components/ui/quick-number-calculator";
import { useToast } from "@/hooks/useToast";
import { useDistanceUnit } from "@/hooks/useDistanceUnit";
import { currentHitPointsFollowsMax, syncCurrentHitPointsOnMaxChange } from "@/utils/hitPoints.utils";
import { LabelWithHelp } from "@/components/character/fieldHelp/CharacterFieldHelp";
import { fieldBounds } from "@/lib/characterFieldHelp";

const SIZES = ["Tiny", "Small", "Medium", "Large", "Huge", "Gargantuan"] as const;

interface NpcStatisticsUpdateProps {
  accentColor: string;
  form: UseFormReturn<FieldValues>;
  /** Layout classes; replaces the default battle-tab spans. */
  className?: string;
  /** Extra fields at the bottom of the card (General tab: passive perception). */
  children?: ReactNode;
}

export default function NpcStatisticsUpdate({ accentColor, form, className, children }: NpcStatisticsUpdateProps) {
  const t = useTranslations("characterDetail.battle");
  const tEdit = useTranslations("characterDetail.edit");
  const { displayFt, toFeet, unitLabel } = useDistanceUnit();
  const currentHitPointsInput = form.watch("stats.currentHitPoints");
  const maxHitPointsInput = form.watch("stats.maxHitPoints");
  const currentHitPointsValue = Number(currentHitPointsInput ?? 0);
  const maxHitPointsValue = Number(maxHitPointsInput ?? 0);
  const safeCurrentHitPoints = Number.isFinite(currentHitPointsValue) ? Math.max(0, currentHitPointsValue) : 0;
  const safeMaxHitPoints = Number.isFinite(maxHitPointsValue) ? Math.max(0, maxHitPointsValue) : 0;
  /** Current HP follows max while empty or equal to it (FR-character-statistics-card). */
  const currentFollowsMax = currentHitPointsFollowsMax(currentHitPointsInput, maxHitPointsInput);

  function handleMaxHitPointsChange(nextMax: number, onChange: (value: number) => void) {
    const nextCurrent = syncCurrentHitPointsOnMaxChange(
      form.getValues("stats.currentHitPoints"),
      form.getValues("stats.maxHitPoints"),
      nextMax,
    );
    onChange(nextMax);
    if (nextCurrent !== undefined) {
      form.setValue("stats.currentHitPoints", nextCurrent, { shouldDirty: true, shouldValidate: true });
    }
  }

  const currentHpConstraintWarning = tEdit("quickWarnings.currentOutOfBounds");
  const maxHpConstraintWarning = tEdit("quickWarnings.maxBelowCurrent");
  const { info } = useToast();

  function handleCurrentHpConstraintResult(payload: { wasClamped: boolean; source: "quick-action" | "direct-input" }) {
    if (payload.wasClamped) {
      info(currentHpConstraintWarning);
    }

    form.clearErrors(["stats.currentHitPoints", "stats.maxHitPoints"]);
  }

  function handleMaxHpConstraintResult(payload: { wasClamped: boolean; source: "quick-action" | "direct-input" }) {
    if (payload.wasClamped) {
      info(maxHpConstraintWarning);
    }

    form.clearErrors(["stats.currentHitPoints", "stats.maxHitPoints"]);
  }

  const hitPointsRollValue = form.watch("hitPointsRoll") || "";
  const [level, dice, modifier] = parseHitPointsRoll(hitPointsRollValue);

  function parseHitPointsRoll(base: string): [string, string, string] {
    const level: string = base && base.includes("d") ? base.split("d")[0] : "";
    const dice: string = base && base.includes("d") ? base.split("d")[1].split("+")[0] : "";
    const modifier: string = base && base.includes("+") ? base.split("+")[1] : "";
    return [level, dice, modifier];
  }

  function buildHitPointsRoll(level: string, dice: string, modifier: string): string {
    if (!level && !dice && !modifier) return "";
    return `${level}d${dice}${Number(modifier) > 0 ? `+${modifier}` : ""}`;
  }

  return (
    <Card
      className={`gap-3 p-4 md:px-6 ${className ?? "col-span-3 2xl:col-span-2 h-fit"}`}
      role="region"
      aria-labelledby="stats-heading-edit">
      <h2
        id="stats-heading-edit"
        className={`text-xl sm:text-2xl font-semibold ${accentColor}`}>
        {t("stats")}
      </h2>

      <div className="grid grid-cols-2 gap-4">
        {/* Classe d'Armure */}
        <Controller
          name="stats.armorClass"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field
              data-invalid={fieldState.invalid}
              orientation="vertical">
              <LabelWithHelp
                field="armorClass"
                htmlFor="armor-class"
                className="text-sm font-medium truncate">
                {t("armorClass")}
              </LabelWithHelp>
              <NumberInput
                {...field}
                value={field.value ?? ""}
                id="armor-class"
                aria-invalid={fieldState.invalid}
                aria-describedby={fieldState.error ? "armor-class-error" : undefined}
                placeholder={t("armorClass")}
                min={fieldBounds("armorClass").min}
                startAdornment={
                  <Image
                    src={ShieldIcon}
                    alt=""
                    aria-hidden="true"
                    width={20}
                    height={20}
                    className="size-5 brightness-0 invert"
                  />
                }
              />

              {fieldState.error && (
                <FieldError
                  id="armor-class-error"
                  errors={[fieldState.error]}
                />
              )}
            </Field>
          )}
        />

        {/* Initiative */}
        <Controller
          name="stats.initiative"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field
              data-invalid={fieldState.invalid}
              orientation="vertical">
              <LabelWithHelp
                field="initiative"
                htmlFor="initiative"
                className="text-sm font-medium">
                {tEdit("initiative")}
              </LabelWithHelp>
              <NumberInput
                {...field}
                value={field.value ?? ""}
                id="initiative"
                aria-invalid={fieldState.invalid}
                aria-describedby={fieldState.error ? "initiative-error" : undefined}
                placeholder={tEdit("initiative")}
                startAdornment={
                  <Dices
                    size={20}
                    className="size-5 text-white shrink-0"
                    aria-hidden="true"
                  />
                }
              />
              {fieldState.error && (
                <FieldError
                  id="initiative-error"
                  errors={[fieldState.error]}
                />
              )}
            </Field>
          )}
        />
      </div>
      <div className="w-fit">
        {/* Taille */}
        <Controller
          name="stats.size"
          control={form.control}
          defaultValue="Medium"
          render={({ field, fieldState }) => (
            <Field
              data-invalid={fieldState.invalid}
              orientation="vertical">
              <LabelWithHelp
                field="size"
                htmlFor="size"
                className="text-sm font-medium">
                {tEdit("size")}
              </LabelWithHelp>
              <div className="flex items-center gap-1 bg-gray-middle-light rounded-[15px] pl-2">
                <RulerIcon
                  size={20}
                  className="text-white shrink-0"
                  aria-hidden="true"
                />
                <Select
                  value={field.value || "Medium"}
                  onValueChange={field.onChange}>
                  <SelectTrigger
                    id="size"
                    className="border-none bg-transparent">
                    <SelectValue placeholder={tEdit("selectSize")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {SIZES.map((size) => (
                        <SelectItem
                          key={size}
                          value={size}>
                          {t(`sizes.${size}` as Parameters<typeof t>[0])}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
              {fieldState.error && (
                <FieldError
                  id="size-error"
                  errors={[fieldState.error]}
                />
              )}
            </Field>
          )}
        />
      </div>

      {/* Vitesses */}
      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-medium">{tEdit("speeds")}</h3>
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-2">
          <Controller
            name="stats.speed.walk"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field
                data-invalid={fieldState.invalid}
                orientation="vertical">
                <LabelWithHelp
                  field="speedWalk"
                  htmlFor="speed-walk"
                  className="text-sm">
                  {tEdit("walk")}
                </LabelWithHelp>
                <StoredUnitNumberInput
                  {...field}
                  storedValue={field.value}
                  onStoredChange={field.onChange}
                  toDisplay={displayFt}
                  toStored={toFeet}
                  id="speed-walk"
                  inputMode="decimal"
                  step="any"
                  min={fieldBounds("speedWalk").min}
                  className="text-sm"
                  startAdornment={
                    <Image
                      src={RunningIcon}
                      alt=""
                      aria-hidden="true"
                      className="size-6 brightness-0 invert"
                    />
                  }
                  endAdornment={unitLabel}
                />
                {fieldState.error && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
          <Controller
            name="stats.speed.climb"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field
                data-invalid={fieldState.invalid}
                orientation="vertical">
                <LabelWithHelp
                  field="speedClimb"
                  htmlFor="speed-climb"
                  className="text-sm">
                  {tEdit("climb")}
                </LabelWithHelp>
                <StoredUnitNumberInput
                  {...field}
                  storedValue={field.value}
                  onStoredChange={field.onChange}
                  toDisplay={displayFt}
                  toStored={toFeet}
                  id="speed-climb"
                  inputMode="decimal"
                  step="any"
                  className="text-sm"
                  min={fieldBounds("speedClimb").min}
                  startAdornment={
                    <Mountain
                      size={24}
                      className="text-white"
                      aria-hidden="true"
                    />
                  }
                  endAdornment={unitLabel}
                />
                {fieldState.error && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
          <Controller
            name="stats.speed.swim"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field
                data-invalid={fieldState.invalid}
                orientation="vertical">
                <LabelWithHelp
                  field="speedSwim"
                  htmlFor="speed-swim"
                  className="text-sm">
                  {tEdit("swim")}
                </LabelWithHelp>
                <StoredUnitNumberInput
                  {...field}
                  storedValue={field.value}
                  onStoredChange={field.onChange}
                  toDisplay={displayFt}
                  toStored={toFeet}
                  id="speed-swim"
                  inputMode="decimal"
                  step="any"
                  min={fieldBounds("speedSwim").min}
                  className="text-sm"
                  startAdornment={
                    <Waves
                      size={24}
                      className="text-white"
                      aria-hidden="true"
                    />
                  }
                  endAdornment={unitLabel}
                />
                {fieldState.error && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
          <Controller
            name="stats.speed.fly"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field
                data-invalid={fieldState.invalid}
                orientation="vertical">
                <LabelWithHelp
                  field="speedFly"
                  htmlFor="speed-fly"
                  className="text-sm">
                  {tEdit("fly")}
                </LabelWithHelp>
                <StoredUnitNumberInput
                  {...field}
                  storedValue={field.value}
                  onStoredChange={field.onChange}
                  toDisplay={displayFt}
                  toStored={toFeet}
                  id="speed-fly"
                  inputMode="decimal"
                  step="any"
                  className="text-sm"
                  min={fieldBounds("speedFly").min}
                  startAdornment={
                    <Bird
                      size={24}
                      className="text-white"
                      aria-hidden="true"
                    />
                  }
                  endAdornment={unitLabel}
                />
                {fieldState.error && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
          <Controller
            name="stats.speed.burrow"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field
                data-invalid={fieldState.invalid}
                orientation="vertical">
                <LabelWithHelp
                  field="speedBurrow"
                  htmlFor="speed-burrow"
                  className="text-sm">
                  {tEdit("burrow")}
                </LabelWithHelp>
                <StoredUnitNumberInput
                  {...field}
                  storedValue={field.value}
                  onStoredChange={field.onChange}
                  toDisplay={displayFt}
                  toStored={toFeet}
                  id="speed-burrow"
                  inputMode="decimal"
                  step="any"
                  className="text-sm"
                  min={fieldBounds("speedBurrow").min}
                  startAdornment={
                    <Shovel
                      size={24}
                      className="text-white"
                      aria-hidden="true"
                    />
                  }
                  endAdornment={unitLabel}
                />
                {fieldState.error && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
        </div>
      </div>

      {/* Points de Vie */}
      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-medium">{t("healthPoints")}</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2 items-center">
          <Controller
            name="stats.currentHitPoints"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field
                data-invalid={fieldState.invalid}
                orientation="vertical">
                <LabelWithHelp
                  field="currentHitPoints"
                  htmlFor="health-current"
                  className="text-sm truncate">
                  {tEdit("currentHP")}
                </LabelWithHelp>
                <QuickNumberCalculator
                  value={field.value ?? ""}
                  currentValue={field.value}
                  min={fieldBounds("currentHitPoints").min}
                  max={safeMaxHitPoints}
                  onValueChange={(nextValue) => field.onChange(nextValue)}
                  onApply={(nextValue) => field.onChange(nextValue)}
                  onConstraintResult={({ wasClamped, source }) =>
                    handleCurrentHpConstraintResult({ wasClamped, source })
                  }
                  triggerLabel={tEdit("quickCalculatorFor", { field: tEdit("currentHP") })}
                  inputLabel={tEdit("quickCalculatorValue", { field: tEdit("currentHP") })}
                  tooltipPlaceholder={tEdit("quickNumberPlaceholder")}
                  inputProps={{
                    id: "health-current",
                    className: "text-sm",
                    name: field.name,
                    onBlur: field.onBlur,
                    "aria-invalid": fieldState.invalid,
                    "aria-describedby": fieldState.error ? "health-current-error" : undefined,
                  }}
                />
                {fieldState.error && <FieldError id="health-current-error">{fieldState.error.message}</FieldError>}
              </Field>
            )}
          />
          <Controller
            name="stats.maxHitPoints"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field
                data-invalid={fieldState.invalid}
                orientation="vertical">
                <LabelWithHelp
                  field="maxHitPoints"
                  htmlFor="health-max"
                  className="text-sm truncate">
                  {tEdit("maxHP")}
                </LabelWithHelp>
                <QuickNumberCalculator
                  value={field.value ?? ""}
                  currentValue={field.value}
                  min={currentFollowsMax ? 0 : safeCurrentHitPoints}
                  onValueChange={(nextValue) => handleMaxHitPointsChange(nextValue, field.onChange)}
                  onApply={(nextValue) => handleMaxHitPointsChange(nextValue, field.onChange)}
                  onConstraintResult={({ wasClamped, source }) => handleMaxHpConstraintResult({ wasClamped, source })}
                  triggerLabel={tEdit("quickCalculatorFor", { field: tEdit("maxHP") })}
                  inputLabel={tEdit("quickCalculatorValue", { field: tEdit("maxHP") })}
                  tooltipPlaceholder={tEdit("quickNumberPlaceholder")}
                  inputProps={{
                    id: "health-max",
                    className: "text-sm",
                    name: field.name,
                    onBlur: field.onBlur,
                    "aria-invalid": fieldState.invalid,
                    "aria-describedby": fieldState.error ? "health-max-error" : undefined,
                  }}
                />
                {fieldState.error && <FieldError id="health-max-error">{fieldState.error.message}</FieldError>}
              </Field>
            )}
          />
          <Controller
            name="stats.tempHitPoints"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field
                data-invalid={fieldState.invalid}
                orientation="vertical">
                <LabelWithHelp
                  field="tempHitPoints"
                  htmlFor="health-temp"
                  className="text-sm truncate">
                  {tEdit("tempHP")}
                </LabelWithHelp>
                <QuickNumberCalculator
                  value={field.value ?? ""}
                  currentValue={field.value}
                  min={fieldBounds("tempHitPoints").min}
                  onValueChange={(nextValue) => field.onChange(nextValue)}
                  onApply={(nextValue) => field.onChange(nextValue)}
                  triggerLabel={tEdit("quickCalculatorFor", { field: tEdit("tempHP") })}
                  inputLabel={tEdit("quickCalculatorValue", { field: tEdit("tempHP") })}
                  tooltipPlaceholder={tEdit("quickNumberPlaceholder")}
                  inputProps={{
                    id: "health-temp",
                    className: "text-sm",
                    name: field.name,
                    onBlur: field.onBlur,
                    "aria-invalid": fieldState.invalid,
                    "aria-describedby": fieldState.error ? "health-temp-error" : undefined,
                  }}
                />
                {fieldState.error && (
                  <FieldError
                    id="health-temp-error"
                    errors={[fieldState.error]}
                  />
                )}
              </Field>
            )}
          />
        </div>
      </div>

      {/* Hit Points Roll */}
      <div className="flex flex-col gap-2">
        <h3 className="text-sm font-medium">{t("hitDice")}</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 items-center">
          <Controller
            name="hitPointsRoll"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field
                data-invalid={fieldState.invalid}
                orientation="vertical">
                <LabelWithHelp
                  field="npcHitDiceCount"
                  htmlFor="hit-points-roll-level"
                  className="text-sm">
                  {t("multiplicator")}
                </LabelWithHelp>
                <Input
                  id="hit-points-roll-level"
                  className="text-sm"
                  min={fieldBounds("npcHitDiceCount").min}
                  type="number"
                  value={level}
                  onChange={(e) => {
                    const newLevel = e.target.value;
                    field.onChange(buildHitPointsRoll(newLevel, dice, modifier));
                  }}
                />
                {fieldState.error && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
          <Controller
            name="hitPointsRoll"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field
                data-invalid={fieldState.invalid}
                orientation="vertical">
                <LabelWithHelp
                  field="hitDice"
                  htmlFor="hit-points-roll-dice"
                  className="text-sm truncate">
                  {t("hitDice")}
                </LabelWithHelp>
                <Select
                  value={dice}
                  onValueChange={(value) => {
                    field.onChange(buildHitPointsRoll(level, value, modifier));
                  }}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent position="item-aligned">
                    <SelectGroup>
                      <SelectItem value="6">d6</SelectItem>
                      <SelectItem value="8">d8</SelectItem>
                      <SelectItem value="10">d10</SelectItem>
                      <SelectItem value="12">d12</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
                {fieldState.error && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
          <Controller
            name="hitPointsRoll"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field
                data-invalid={fieldState.invalid}
                orientation="vertical">
                <LabelWithHelp
                  field="npcHitDiceBonus"
                  htmlFor="hit-points-roll-modifier"
                  className="text-sm truncate">
                  {t("bonusHealthDice")}
                </LabelWithHelp>
                <Input
                  id="hit-points-roll-modifier"
                  className="text-sm"
                  min={fieldBounds("npcHitDiceBonus").min}
                  type="number"
                  value={modifier}
                  onChange={(e) => {
                    const newModifier = e.target.value;
                    field.onChange(buildHitPointsRoll(level, dice, newModifier));
                  }}
                />
                {fieldState.error && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
        </div>
      </div>
      {children}
    </Card>
  );
}
