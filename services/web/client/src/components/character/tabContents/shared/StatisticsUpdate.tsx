import { useState, type ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { Field, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NumberInput } from "@/components/ui/number-input";
import { StoredUnitNumberInput } from "@/components/ui/stored-unit-number-input";
import { useTranslations } from "next-intl";
import { Controller, UseFormReturn, FieldValues } from "react-hook-form";
import { Bird, Dices, Mountain, RulerIcon, Shovel, Waves } from "lucide-react";
import ShieldIcon from "@public/assets/icons/shield-icon.svg";
import RunningIcon from "@public/assets/icons/running-icon.svg";
import Image from "next/image";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { QuickNumberCalculator } from "@/components/ui/quick-number-calculator";
import { useToast } from "@/hooks/useToast";
import { useDistanceUnit } from "@/hooks/useDistanceUnit";
import { SpellcastingSelector } from "@/components/character/tabContents/magic/shared/SpellcastingParts";
import { currentHitPointsFollowsMax, syncCurrentHitPointsOnMaxChange } from "@/utils/hitPoints.utils";
import { LabelWithHelp } from "@/components/character/fieldHelp/CharacterFieldHelp";
import { fieldBounds } from "@/lib/characterFieldHelp";

const SIZES = ["Tiny", "Small", "Medium", "Large", "Huge", "Gargantuan"] as const;
interface StatisticsProps {
  accentColor: string;
  form: UseFormReturn<FieldValues>;
  /** Layout classes; replaces the default battle-tab spans. */
  className?: string;
}
export default function StatisticsUpdate({ accentColor, form, className }: StatisticsProps) {
  const t = useTranslations("characterDetail.battle");
  const tEdit = useTranslations("characterDetail.edit");
  const tClass = useTranslations("classes");
  const tGeneral = useTranslations("characterDetail.player.general");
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

  function handleHitDiceRemainingConstraintResult(
    index: number,
    maxCeiling: number,
    payload: {
      attemptedValue: number;
      appliedValue: number;
      wasClamped: boolean;
      source: "quick-action" | "direct-input";
    },
  ) {
    const path = `class.${index}.hitDiceRemaining`;

    if (payload.wasClamped && payload.attemptedValue > maxCeiling) {
      form.setError(path as never, {
        type: "manual",
        message: tEdit("hitDiceRemainingExceedsClassLevel", { max: maxCeiling }),
      });
      info(tEdit("quickWarnings.hitDiceRemainingClamped"));
      return;
    }

    if (!payload.wasClamped) {
      form.clearErrors(path as never);
      void form.trigger(path as never);
    }
  }

  // Read the classes, do not own them: a second useFieldArray on "class" would keep its own field ids,
  // regenerated on every change of the Character card's array (rows remounted, stale values).
  const classes = (form.watch("class") || []) as Array<{ name?: string }>;
  // Multiclass: one class's hit dice at a time, same selector as the Character card
  const [selectedClassIndex, setSelectedClassIndex] = useState(0);
  const activeClassIndex = Math.min(selectedClassIndex, Math.max(0, classes.length - 1));
  const classErrors = form.formState.errors.class;
  const invalidClassIndices = new Set(
    (Array.isArray(classErrors) ? classErrors : []).flatMap((e, i) => (e ? [i] : [])),
  );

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

      {/* Field families: speeds and hit points open with their title centred in a divider (FR-character-general-bento-layout) */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-3">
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
        </div>
        {/* Vitesses */}
        <div
          className="flex flex-col gap-2"
          role="group"
          aria-labelledby="stats-speeds-heading-edit">
          <DividerHeading id="stats-speeds-heading-edit">{tEdit("speeds")}</DividerHeading>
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
                    className="text-xs">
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
                    className="text-xs">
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
                    className="text-xs">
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
                    className="text-xs">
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
                    className="text-xs">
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
        <div
          className="flex flex-col gap-4"
          role="group"
          aria-labelledby="stats-hp-heading-edit">
          <div className="flex flex-col gap-2">
            <DividerHeading id="stats-hp-heading-edit">{t("healthPoints")}</DividerHeading>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2">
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
                      className="text-xs truncate">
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
                      className="text-xs truncate">
                      {tEdit("maxHP")}
                    </LabelWithHelp>
                    <QuickNumberCalculator
                      value={field.value ?? ""}
                      currentValue={field.value}
                      min={currentFollowsMax ? 0 : safeCurrentHitPoints}
                      onValueChange={(nextValue) => handleMaxHitPointsChange(nextValue, field.onChange)}
                      onApply={(nextValue) => handleMaxHitPointsChange(nextValue, field.onChange)}
                      onConstraintResult={({ wasClamped, source }) =>
                        handleMaxHpConstraintResult({ wasClamped, source })
                      }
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
                      className="text-xs truncate">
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
            <h4 className="text-sm font-medium">{t("hitPointsRoll")}</h4>
            {classes.length > 1 && (
              <SpellcastingSelector
                labels={classes.map((c, i) =>
                  c?.name ? tClass(c.name as Parameters<typeof tClass>[0]) : `${tGeneral("class")} ${i + 1}`,
                )}
                selectedIndex={activeClassIndex}
                onSelect={setSelectedClassIndex}
                invalidIndices={invalidClassIndices}
                errorLabel={tGeneral("classContainsErrors")}
                ariaLabel={tGeneral("classSelector")}
              />
            )}
            <div className="flex flex-col gap-3">
              {classes.map((_, index) => {
                if (index !== activeClassIndex) return null;
                const globalLevelNum = Number(form.watch("progression.level")) || 1;
                const classLevelsWatch = (form.watch("class") || []) as Array<{ level?: unknown }>;
                const totalClassLevels = classLevelsWatch.reduce(
                  (sum: number, c) => sum + (parseInt(String(c?.level ?? 0), 10) || 0),
                  0,
                );
                const currentClassLevel = parseInt(String(form.watch(`class.${index}.level`) ?? ""), 10) || 1;
                const otherClassLevelsSum = totalClassLevels - currentClassLevel;
                const maxLevelForThisClass = globalLevelNum - otherClassLevelsSum;

                const className = form.watch(`class.${index}.name`);
                const shareAllowed = Math.max(0, maxLevelForThisClass);
                const dicePoolCeiling = Math.min(currentClassLevel, shareAllowed);

                return (
                  <div
                    key={index}
                    className="grid grid-cols-1 sm:grid-cols-3 gap-2 justify-between">
                    <Controller
                      name={`class.${index}.level`}
                      control={form.control}
                      render={({ field, fieldState }) => (
                        <Field
                          data-invalid={fieldState.invalid}
                          orientation="vertical">
                          <LabelWithHelp
                            field="classLevel"
                            htmlFor={`class-${index}-level`}
                            className="text-xs">
                            {className ? `${t("hitLevel")} (${tClass(className)})` : t("hitLevel")}
                          </LabelWithHelp>
                          <Input
                            {...field}
                            value={field.value === undefined || field.value === null ? "" : field.value}
                            id={`class-${index}-level`}
                            type="number"
                            className="text-sm"
                            min={fieldBounds("classLevel").min}
                            max={maxLevelForThisClass}
                            onChange={(e) => {
                              const raw = e.target.value.trim();
                              if (raw === "") {
                                field.onChange("");
                                return;
                              }
                              const parsed = Number(raw);
                              if (!Number.isFinite(parsed)) return;

                              const floor = 1;
                              const ceil = Math.min(20, Math.max(floor, maxLevelForThisClass));
                              const clampedLevel = Math.max(floor, Math.min(ceil, Math.floor(parsed)));

                              field.onChange(clampedLevel);

                              const g = Number(form.getValues("progression.level")) || 1;
                              const cls = (form.getValues("class") || []) as Array<{ level?: unknown }>;
                              let totalNext = 0;
                              for (let j = 0; j < cls.length; j++) {
                                const v = j === index ? clampedLevel : parseInt(String(cls[j]?.level ?? 0), 10) || 0;
                                totalNext += v;
                              }
                              const sumOthersNext = totalNext - clampedLevel;
                              const shareNext = Math.max(0, g - sumOthersNext);
                              const cap = Math.min(clampedLevel, shareNext);
                              const remPath = `class.${index}.hitDiceRemaining`;
                              const remRaw = form.getValues(remPath);
                              if (typeof remRaw === "number" && !Number.isNaN(remRaw) && remRaw > cap) {
                                form.setValue(remPath, cap, { shouldDirty: true, shouldValidate: true });
                              }
                            }}
                          />
                          {fieldState.error && <FieldError errors={[fieldState.error]} />}
                        </Field>
                      )}
                    />
                    <Controller
                      name={`class.${index}.hitDice`}
                      control={form.control}
                      render={({ field, fieldState }) => (
                        <Field
                          data-invalid={fieldState.invalid}
                          orientation="vertical">
                          <LabelWithHelp
                            field="hitDice"
                            htmlFor={`class-${index}-hitdice`}
                            className="text-xs">
                            {t("hitDice")}
                          </LabelWithHelp>
                          <Select
                            value={field.value ? String(field.value) : ""}
                            onValueChange={(value) => field.onChange(Number(value))}>
                            <SelectTrigger id={`class-${index}-hitdice`}>
                              <SelectValue placeholder={t("hitDice")} />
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
                      name={`class.${index}.hitDiceRemaining`}
                      control={form.control}
                      render={({ field, fieldState }) => {
                        const stored = field.value;
                        const cappedStored =
                          typeof stored === "number" && !Number.isNaN(stored)
                            ? Math.max(0, Math.min(Math.floor(stored), dicePoolCeiling))
                            : undefined;
                        /** Vide si non persisté : ne pas miroiter le niveau de classe dans ce champ */
                        const displayRem = typeof cappedStored === "number" ? cappedStored : "";
                        /** Base des actions +/- quand aucune valeur enregistrée (comportement = pool plein) */
                        const currentForDiceOps = typeof cappedStored === "number" ? cappedStored : dicePoolCeiling;
                        const effectiveRemainingForUsed =
                          typeof cappedStored === "number" ? cappedStored : dicePoolCeiling;
                        const hitDiceUsed = dicePoolCeiling - effectiveRemainingForUsed;

                        return (
                          <Field
                            data-invalid={fieldState.invalid}
                            orientation="vertical">
                            <LabelWithHelp
                              field="hitDiceRemaining"
                              htmlFor={`class-${index}-hit-dice-left`}
                              className="text-xs">
                              {t("hitDiceRemaining")}
                            </LabelWithHelp>
                            <QuickNumberCalculator
                              value={displayRem}
                              currentValue={currentForDiceOps}
                              min={fieldBounds("hitDiceRemaining").min}
                              max={dicePoolCeiling}
                              onEmptyInput={() => field.onChange(dicePoolCeiling)}
                              onValueChange={(nextValue) =>
                                field.onChange(Math.max(0, Math.min(nextValue, dicePoolCeiling)))
                              }
                              onApply={(nextValue) => field.onChange(Math.max(0, Math.min(nextValue, dicePoolCeiling)))}
                              onConstraintResult={(payload) =>
                                handleHitDiceRemainingConstraintResult(index, dicePoolCeiling, payload)
                              }
                              triggerLabel={tEdit("quickCalculatorFor", { field: t("hitDiceRemaining") })}
                              inputLabel={tEdit("quickCalculatorValue", { field: t("hitDiceRemaining") })}
                              tooltipPlaceholder={tEdit("quickNumberPlaceholder")}
                              inputProps={{
                                id: `class-${index}-hit-dice-left`,
                                className: "text-sm",
                                onBlur: () => {
                                  field.onBlur();
                                  const remPath = `class.${index}.hitDiceRemaining`;
                                  const raw = form.getValues(remPath as never);
                                  if (raw === undefined || raw === null) {
                                    form.setValue(remPath as never, dicePoolCeiling as never, {
                                      shouldDirty: true,
                                      shouldValidate: true,
                                    });
                                  }
                                },
                                "aria-invalid": fieldState.invalid,
                                "aria-describedby": fieldState.error ? `class-${index}-hit-dice-left-error` : undefined,
                              }}
                            />
                            <p className="text-xs text-muted-foreground tabular-nums pt-0.5">
                              {t("hitDiceUsed")}: {hitDiceUsed}
                            </p>
                            {fieldState.error && (
                              <FieldError
                                id={`class-${index}-hit-dice-left-error`}
                                errors={[fieldState.error]}
                              />
                            )}
                          </Field>
                        );
                      }}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
}

/** Family title centred in a horizontal divider. */
function DividerHeading({ id, children }: { id: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <span
        aria-hidden="true"
        className="h-px flex-1 bg-border"
      />
      <h3
        id={id}
        className="shrink-0 text-sm font-semibold">
        {children}
      </h3>
      <span
        aria-hidden="true"
        className="h-px flex-1 bg-border"
      />
    </div>
  );
}
