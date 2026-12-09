import { Player } from "@/types/character";
import {
  Controller,
  UseFormReturn,
  useFieldArray,
  FieldValues,
  useFormState,
  type FieldError as RhfFieldError,
} from "react-hook-form";
import { useEffect, useState, type ReactNode } from "react";
import { Field, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { useTranslations } from "next-intl";
import { SelectTrigger, Select, SelectValue, SelectContent, SelectItem, SelectGroup } from "@/components/ui/select";
import { ClassNameEnum, AlignmentEnum } from "@/schemas/character";
import { getLevelFromExperience, getExperienceForLevel, isLevelXpSynced } from "@/utils/global.utils";
import { Button } from "@/components/ui/button";
import { DeleteIconButton } from "@/components/ui/delete-icon-button";
import { ArrowRightLeft, Plus } from "lucide-react";
import { TagInput } from "@/components/ui/tag-input";
import { ComboboxInput } from "@/components/ui/combobox-input";
import CharacterNameFields from "@/components/character/tabContents/general/form/CharacterNameFields";
import AbilityScoresEdit from "@/components/character/tabContents/general/form/AbilityScoresEdit";
import AbilitiesUpdateSection from "@/components/character/tabContents/shared/AbilitiesUpdateSection";
import ProficiencyBonusEditCard from "@/components/character/tabContents/general/form/ProficiencyBonusEditCard";
import SavingThrowsEdit from "@/components/character/tabContents/general/form/SavingThrowsEdit";
import SkillsEditCard from "@/components/character/tabContents/general/form/SkillsEditCard";
import GeneralSectionCard from "@/components/character/tabContents/general/shared/GeneralSectionCard";
import {
  GENERAL_ABILITIES_LIST_MAX_HEIGHT_CLASS,
  GENERAL_BENTO_CONTAINER_CLASS,
  GENERAL_BENTO_GRID_CLASS,
  GENERAL_BENTO_STACK_GAP_CLASS,
  PLAYER_GRID_ROWS_CLASS,
  PLAYER_EDIT_SLOTS as SLOTS,
} from "@/components/character/tabContents/general/shared/generalBentoLayout";
import StatisticsUpdate from "@/components/character/tabContents/shared/StatisticsUpdate";
import { useAppSelector } from "@/store/hooks";
import { selectIsSessionLaunched } from "@/store/slices/sessionSlice";
import SensesUpdateSection from "@/components/character/tabContents/general/shared/SensesUpdateSection";
import { addClassLevels, defaultHitDie, MAX_CLASSES } from "@/utils/multiclass.utils";
import { SpellcastingSelector } from "@/components/character/tabContents/magic/shared/SpellcastingParts";
import { CharacterFieldHelp, LabelWithHelp } from "@/components/character/fieldHelp/CharacterFieldHelp";
import { fieldBounds } from "@/lib/characterFieldHelp";

interface PlayerGeneralTabEditProps {
  player: Player;
  accentColor: string;
  /** @see FR-character-detail-view */
  avatar?: ReactNode;
  form: UseFormReturn<FieldValues>;
}

export default function PlayerGeneralTabEdit({ player, accentColor, avatar, form }: PlayerGeneralTabEditProps) {
  type PlayerClassEntry = { name?: string; level?: number | string; hitDiceRemaining?: number };

  const t = useTranslations("characterDetail.player.general");
  const tEdit = useTranslations("characterDetail.edit");
  const tClass = useTranslations("classes");
  const tAlignment = useTranslations("alignments");
  const isSessionLaunched = useAppSelector(selectIsSessionLaunched);
  void player; // Silence unused player prop warning
  const { errors } = useFormState({ control: form.control });
  const classErrors = errors.class as Array<{ hitDiceRemaining?: RhfFieldError } | undefined> | undefined;

  const {
    fields: abilitiesFields,
    append: appendAbility,
    remove: removeAbility,
  } = useFieldArray({
    control: form.control,
    name: "abilities",
  });

  // Alignements de base pour les players (excluant "Unaligned" et les "Any" alignments)
  // La liste complète AlignmentEnum.options sera utilisée pour les NPCs
  const playerAlignments = AlignmentEnum.options.filter(
    (alignment) => !alignment.startsWith("Any") && alignment !== "Unaligned",
  );

  // Calculer la perception passive automatiquement
  const calculatePassivePerception = (): number => {
    const wisdomScore = form.watch("stats.abilityScores.wisdom") || 10;
    const wisdomModifier = Math.floor((wisdomScore - 10) / 2);
    const perceptionMastery = form.watch("stats.masteries.perception") || 0;
    const proficiencyBonus = form.watch("stats.proficiencyBonus") || 2;

    // Base : 10 + modificateur de Sagesse
    let passivePerception = 10 + wisdomModifier;

    // Si maîtrisé en Perception (niveau 2 ou 3), ajouter le bonus
    if (perceptionMastery === 2) {
      passivePerception += proficiencyBonus;
    } else if (perceptionMastery === 3) {
      // Expertise : double bonus
      passivePerception += proficiencyBonus * 2;
    } else if (perceptionMastery === 1) {
      // Demi-maîtrise
      passivePerception += Math.floor(proficiencyBonus / 2);
    }

    return passivePerception;
  };

  // Gestion dynamique des classes
  const {
    fields: classFields,
    append: appendClass,
    remove: removeClass,
  } = useFieldArray({
    control: form.control,
    name: "class",
  });

  // Multiclass: one class edited at a time, picked by the selector (FR-character-general-bento-layout)
  const [selectedClassIndex, setSelectedClassIndex] = useState(0);
  const activeClassIndex = Math.min(selectedClassIndex, Math.max(0, classFields.length - 1));
  const classNames = ((form.watch("class") || []) as PlayerClassEntry[]).map((c) => c?.name);
  const invalidClassIndices = new Set(
    (Array.isArray(errors.class) ? errors.class : []).flatMap((e, i) => (e ? [i] : [])),
  );

  /** Adds a level-1 class, freeing a level for it first (getValues guards a double click). */
  const addClass = () => {
    const current = (form.getValues("class") || []) as PlayerClassEntry[];
    const next = addClassLevels(form.getValues("progression.level"), current);
    if (!next) return;
    if (next.globalLevel !== Number(form.getValues("progression.level"))) {
      form.setValue("progression.level", next.globalLevel, { shouldDirty: true });
    }
    next.classes.slice(0, current.length).forEach((entry, i) => {
      if (entry !== current[i]) {
        form.setValue(`class.${i}.level`, entry.level, { shouldDirty: true });
        form.setValue(`class.${i}.hitDiceRemaining`, entry.hitDiceRemaining, { shouldDirty: true });
      }
    });
    appendClass(next.classes[current.length]);
    setSelectedClassIndex(current.length);
    void form.trigger(["progression.level", "class"]);
  };

  // Garantit qu'il y a toujours au moins une rangée de classe à l'affichage
  useEffect(() => {
    // getValues, not classFields: StrictMode runs this twice before the field array updates
    if ((form.getValues("class") || []).length === 0) {
      appendClass({ name: undefined, subclass: "", level: 1, hitDice: 0 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** @see FR-character-general-bento-layout */
  return (
    <div className={`${GENERAL_BENTO_CONTAINER_CLASS} px-2 sm:px-0`}>
      <div
        className={`${GENERAL_BENTO_GRID_CLASS} ${PLAYER_GRID_ROWS_CLASS}`}
        role="main"
        aria-label={t("characterInfoLabel")}>
        {/* Personnage */}
        <Card
          className={`min-w-0 gap-3 p-4 md:px-6 ${SLOTS.character}`}
          role="region"
          aria-labelledby="character-profile-edit">
          {/* Names next to the avatar, like the read-mode identity list (no empty column beside the avatar) */}
          <div className="flex items-start gap-3">
            <div className="@container flex min-w-0 flex-1 flex-col gap-3">
              <h2
                id="character-profile-edit"
                className={`text-xl sm:text-2xl font-semibold ${accentColor}`}>
                {t("character")}
              </h2>
              <CharacterNameFields form={form} />
            </div>
            {avatar ? <div className="shrink-0">{avatar}</div> : null}
          </div>
          <div className="flex flex-col gap-4">
            {/* Niveau global (XP) et race */}
            <div className="flex flex-col gap-3">
              <div className="flex flex-row gap-2">
                {/* Race */}
                <Controller
                  name="profile.race"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field
                      data-invalid={fieldState.invalid}
                      orientation="vertical"
                      className="flex-1">
                      <LabelWithHelp
                        field="race"
                        htmlFor="character-race"
                        className="text-sm font-medium">
                        {t("race")}
                      </LabelWithHelp>
                      <Input
                        {...field}
                        value={field.value || ""}
                        id="character-race"
                        aria-invalid={fieldState.invalid}
                        aria-describedby={fieldState.error ? "character-race-error" : undefined}
                        placeholder={t("race")}
                        type="text"
                      />
                      {fieldState.error && (
                        <FieldError
                          id="character-race-error"
                          errors={[fieldState.error]}
                        />
                      )}
                    </Field>
                  )}
                />
                {/* Subrace */}
                <Controller
                  name="profile.subrace"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <Field
                      data-invalid={fieldState.invalid}
                      orientation="vertical"
                      className="flex-1">
                      <LabelWithHelp
                        field="subrace"
                        htmlFor="character-subrace"
                        className="text-sm font-medium">
                        {t("subrace")}
                      </LabelWithHelp>
                      <Input
                        {...field}
                        value={field.value || ""}
                        id="character-subrace"
                        aria-invalid={fieldState.invalid}
                        aria-describedby={fieldState.error ? "character-subrace-error" : undefined}
                        placeholder={t("subrace")}
                        type="text"
                      />
                      {fieldState.error && (
                        <FieldError
                          id="character-subrace-error"
                          errors={[fieldState.error]}
                        />
                      )}
                    </Field>
                  )}
                />
              </div>

              {/* Niveau et XP avec synchronisation */}
              <div className="flex flex-col border-b border-border">
                <div className="flex flex-row gap-2">
                  {/* Level Input */}
                  <Controller
                    name="progression.level"
                    control={form.control}
                    render={({ field, fieldState }) => (
                      <Field
                        data-invalid={fieldState.invalid}
                        orientation="vertical"
                        className="flex-1">
                        <LabelWithHelp
                          field="level"
                          htmlFor="character-level"
                          className="text-sm font-medium">
                          {t("level")}
                        </LabelWithHelp>
                        <Input
                          {...field}
                          value={field.value || ""}
                          id="character-level"
                          aria-invalid={fieldState.invalid}
                          aria-describedby={fieldState.error ? "character-level-error" : undefined}
                          placeholder={tEdit("levelPlaceholder")}
                          type="number"
                          min={fieldBounds("level").min}
                          max={fieldBounds("level").max}
                        />
                        {fieldState.error && (
                          <FieldError
                            id="character-level-error"
                            errors={[fieldState.error]}
                          />
                        )}
                      </Field>
                    )}
                  />

                  {/* XP Input */}
                  <Controller
                    name="progression.experience"
                    control={form.control}
                    render={({ field, fieldState }) => (
                      <Field
                        data-invalid={fieldState.invalid}
                        orientation="vertical"
                        className="flex-1">
                        <LabelWithHelp
                          field="experience"
                          htmlFor="character-xp"
                          className="text-sm font-medium">
                          {t("experience")}
                        </LabelWithHelp>
                        <Input
                          {...field}
                          value={field.value || ""}
                          id="character-xp"
                          aria-invalid={fieldState.invalid}
                          aria-describedby={fieldState.error ? "character-xp-error" : undefined}
                          placeholder={tEdit("zeroPlaceholder")}
                          type="number"
                          min={fieldBounds("experience").min}
                        />
                        {fieldState.error && (
                          <FieldError
                            id="character-xp-error"
                            errors={[fieldState.error]}
                          />
                        )}
                      </Field>
                    )}
                  />
                </div>

                {/* Suggestions de synchronisation */}
                {(() => {
                  const currentLevel = form.watch("progression.level") || 1;
                  const currentXp = form.watch("progression.experience") || 0;
                  const calculatedLevel = getLevelFromExperience(currentXp);
                  const isSynced = isLevelXpSynced(parseInt(currentXp), parseInt(currentLevel));

                  if (isSynced) {
                    return (
                      <div className="flex items-center gap-2 my-2 p-2 bg-green/20 rounded-[23px] text-sm text-green-600 dark:text-green-400">
                        <span>✓ {t("xpLevelSynced")}</span>
                      </div>
                    );
                  }

                  return (
                    <div className="flex flex-col gap-4">
                      <div className="text-xs text-muted-foreground mx-1 mt-2">
                        {calculatedLevel !== currentLevel && (
                          <span>
                            ⚠️{" "}
                            {t("xpLevelMismatch", {
                              xp: currentXp,
                              level: calculatedLevel,
                            })}
                          </span>
                        )}
                      </div>
                      <div className="flex gap-2 mb-2">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            form.setValue("progression.level", calculatedLevel, { shouldDirty: true });
                          }}
                          className="flex-1 text-xs">
                          <ArrowRightLeft className="size-3 mr-1" />
                          {t("syncLevelButton", { level: calculatedLevel })}
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => {
                            const xpForLevel = getExperienceForLevel(currentLevel);
                            form.setValue("progression.experience", xpForLevel, { shouldDirty: true });
                          }}
                          className="flex-1 text-xs">
                          <ArrowRightLeft className="size-3 mr-1" />
                          {t("syncXpButton", { xp: getExperienceForLevel(currentLevel) })}
                        </Button>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Alignement et historique (FR-character-identity-card) */}
              <div className="@container">
                <div className="grid grid-cols-1 gap-3 @sm:grid-cols-2">
                  <Controller
                    name="profile.alignment"
                    control={form.control}
                    render={({ field, fieldState }) => (
                      <Field
                        data-invalid={fieldState.invalid}
                        orientation="vertical">
                        <LabelWithHelp
                          field="alignment"
                          htmlFor="alignment"
                          className="text-sm font-medium">
                          {t("alignment")}
                        </LabelWithHelp>
                        <Select
                          value={field.value || ""}
                          onValueChange={field.onChange}>
                          <SelectTrigger id="alignment">
                            <SelectValue placeholder={t("alignment")} />
                          </SelectTrigger>
                          <SelectContent position="item-aligned">
                            <SelectGroup>
                              {playerAlignments.map((alignment) => (
                                <SelectItem
                                  key={alignment}
                                  value={alignment}>
                                  {tAlignment(alignment as Parameters<typeof tAlignment>[0])}
                                </SelectItem>
                              ))}
                            </SelectGroup>
                          </SelectContent>
                        </Select>
                        {fieldState.error && <FieldError errors={[fieldState.error]} />}
                      </Field>
                    )}
                  />
                  <Controller
                    name="profile.history"
                    control={form.control}
                    render={({ field, fieldState }) => (
                      <Field
                        data-invalid={fieldState.invalid}
                        orientation="vertical">
                        <LabelWithHelp
                          field="background"
                          htmlFor="background"
                          className="text-sm font-medium">
                          {t("background")}
                        </LabelWithHelp>
                        <ComboboxInput
                          id="background"
                          value={field.value || ""}
                          onChange={field.onChange}
                          suggestions={t.raw("proficiencyOptions.backgrounds")}
                          placeholder={t("background")}
                          aria-invalid={fieldState.invalid}
                          aria-describedby={fieldState.error ? "background-error" : undefined}
                        />
                        {fieldState.error && (
                          <FieldError
                            id="background-error"
                            errors={[fieldState.error]}
                          />
                        )}
                      </Field>
                    )}
                  />
                </div>
              </div>

              {/* Classes dynamiques */}
              <div className="flex flex-col gap-3">
                {classFields.length > 0 && (
                  <SpellcastingSelector
                    labels={classFields.map((_, i) =>
                      classNames[i] ? tClass(classNames[i] as Parameters<typeof tClass>[0]) : `${t("class")} ${i + 1}`,
                    )}
                    selectedIndex={activeClassIndex}
                    onSelect={setSelectedClassIndex}
                    invalidIndices={invalidClassIndices}
                    errorLabel={t("classContainsErrors")}
                    ariaLabel={t("classSelector")}
                    trailing={
                      classFields.length < MAX_CLASSES && (
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={addClass}
                          className="border-dashed">
                          <Plus className="size-4" />
                          <span className="truncate">{t("addSecondClass")}</span>
                        </Button>
                      )
                    }
                  />
                )}
                {classFields.map((field, index) => {
                  if (index !== activeClassIndex) return null;
                  const globalLevel = form.watch("progression.level") || 1;
                  const classLevels = (form.watch("class") || []) as PlayerClassEntry[];
                  const totalClassLevels = classLevels.reduce(
                    (sum: number, c) => sum + (parseInt(String(c?.level ?? 0), 10) || 0),
                    0,
                  );
                  const currentClassLevel = parseInt(form.watch(`class.${index}.level`)) || 1;
                  const otherClassLevelsSum = totalClassLevels - currentClassLevel;
                  const maxLevelForThisClass = globalLevel - otherClassLevelsSum;

                  // Récupérer les classes déjà sélectionnées dans les autres champs
                  const selectedClasses = classLevels
                    .map((c, i: number) => (i !== index ? c?.name : null))
                    .filter(Boolean);
                  const hitDiceRemainingError = classErrors?.[index]?.hitDiceRemaining;

                  return (
                    <div
                      key={field.id}
                      className="flex flex-col gap-3">
                      <div className="grid grid-cols-2 gap-2">
                        {/* Class Name Select */}
                        <Controller
                          name={`class.${index}.name`}
                          control={form.control}
                          render={({ field, fieldState }) => (
                            <Field
                              data-invalid={fieldState.invalid}
                              orientation="vertical"
                              className="col-span-2">
                              {/* Level warning and delete sit on the label row (no extra row above the fields) */}
                              <div className="flex min-h-5 items-center justify-between gap-2">
                                <LabelWithHelp
                                  field="className"
                                  htmlFor={`class-name-${index}`}
                                  className="text-sm font-medium">
                                  {t("className")}
                                </LabelWithHelp>
                                <div className="-my-2 flex items-center gap-2">
                                  {totalClassLevels > globalLevel && (
                                    <span className="text-xs text-red px-2 py-1 bg-red/10 rounded">
                                      ⚠️ {t("classLevelExceeds")}
                                    </span>
                                  )}
                                  {classFields.length > 1 && (
                                    <DeleteIconButton
                                      onClick={() => {
                                        removeClass(index);
                                        setSelectedClassIndex(0);
                                      }}
                                      aria-label={t("removeClass", { index: index + 1 })}
                                    />
                                  )}
                                </div>
                              </div>
                              <Select
                                value={field.value || ""}
                                onValueChange={(value) => {
                                  const previousDefault = defaultHitDie(field.value);
                                  const hitDicePath = `class.${index}.hitDice`;
                                  const hitDice = Number(form.getValues(hitDicePath)) || 0;
                                  field.onChange(value);
                                  // Follow the class hit die unless the player picked another one
                                  if (!hitDice || hitDice === previousDefault) {
                                    form.setValue(hitDicePath, defaultHitDie(value) ?? hitDice, { shouldDirty: true });
                                  }
                                }}>
                                <SelectTrigger id={`class-name-${index}`}>
                                  <SelectValue placeholder={t("selectClass")} />
                                </SelectTrigger>
                                <SelectContent position="item-aligned">
                                  <SelectGroup>
                                    {Object.values(ClassNameEnum.enum)
                                      .filter((className) => !selectedClasses.includes(className))
                                      .map((className) => (
                                        <SelectItem
                                          key={className}
                                          value={className}>
                                          {tClass(className)}
                                        </SelectItem>
                                      ))}
                                  </SelectGroup>
                                </SelectContent>
                              </Select>
                              {fieldState.error && <FieldError errors={[fieldState.error]} />}
                            </Field>
                          )}
                        />

                        {/* Class Level */}
                        <Controller
                          name={`class.${index}.level`}
                          control={form.control}
                          render={({ field, fieldState }) => (
                            <Field
                              data-invalid={fieldState.invalid}
                              orientation="vertical">
                              <LabelWithHelp
                                field="classLevel"
                                htmlFor={`class-level-${index}`}
                                className="text-sm font-medium truncate">
                                {t("classLevel")}
                              </LabelWithHelp>
                              <Input
                                {...field}
                                value={field.value === undefined || field.value === null ? "" : field.value}
                                id={`class-level-${index}`}
                                aria-invalid={fieldState.invalid}
                                aria-describedby={
                                  fieldState.error
                                    ? `class-level-${index}-error`
                                    : classErrors?.[index]?.hitDiceRemaining
                                      ? `class-level-${index}-hd-error`
                                      : undefined
                                }
                                placeholder={tEdit("levelPlaceholder")}
                                type="number"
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
                                    const v =
                                      j === index ? clampedLevel : parseInt(String(cls[j]?.level ?? 0), 10) || 0;
                                    totalNext += v;
                                  }
                                  const sumOthersNext = totalNext - clampedLevel;
                                  const shareNext = Math.max(0, g - sumOthersNext);
                                  const cap = Math.min(clampedLevel, shareNext);
                                  const remPath = `class.${index}.hitDiceRemaining`;
                                  const remRaw = form.getValues(remPath);
                                  if (typeof remRaw === "number" && !Number.isNaN(remRaw) && remRaw > cap) {
                                    form.setValue(remPath, cap, {
                                      shouldDirty: true,
                                      shouldValidate: true,
                                    });
                                  }
                                }}
                              />
                              {fieldState.error && (
                                <FieldError
                                  id={`class-level-${index}-error`}
                                  errors={[fieldState.error]}
                                />
                              )}
                            </Field>
                          )}
                        />

                        {/* Subclass Input */}
                        <Controller
                          name={`class.${index}.subclass`}
                          control={form.control}
                          render={({ field, fieldState }) => (
                            <Field
                              data-invalid={fieldState.invalid}
                              orientation="vertical">
                              <LabelWithHelp
                                field="subclass"
                                htmlFor={`class-subclass-${index}`}
                                className="text-sm font-medium">
                                {t("subclass")}
                              </LabelWithHelp>
                              <Input
                                {...field}
                                value={field.value || ""}
                                id={`class-subclass-${index}`}
                                aria-invalid={fieldState.invalid}
                                aria-describedby={fieldState.error ? `class-subclass-${index}-error` : undefined}
                                placeholder={t("subclass")}
                                type="text"
                              />
                              {fieldState.error && (
                                <FieldError
                                  id={`class-subclass-${index}-error`}
                                  errors={[fieldState.error]}
                                />
                              )}
                            </Field>
                          )}
                        />
                      </div>

                      {/* Class level indicator */}
                      <div className="text-xs text-muted-foreground">
                        {t("classLevelInfo", {
                          classLevel: currentClassLevel,
                          totalLevel: totalClassLevels,
                          globalLevel,
                        })}
                      </div>
                      {hitDiceRemainingError && (
                        <FieldError
                          id={`class-level-${index}-hd-error`}
                          errors={[hitDiceRemainingError]}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </Card>

        <StatisticsUpdate
          accentColor={accentColor}
          form={form}
          className={SLOTS.statistics}
        />

        {/* Perception passive */}
        <GeneralSectionCard
          headingId="passive-perception-heading-edit"
          title={t("passivePerception")}
          accentColor={accentColor}
          headingClassName="truncate"
          className={SLOTS.tile}>
          <div className="flex flex-col gap-2">
            <Controller
              name="stats.passivePerception"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field
                  data-invalid={fieldState.invalid}
                  orientation="vertical">
                  <LabelWithHelp
                    field="passivePerception"
                    htmlFor="passive-perception"
                    className="text-sm font-medium">
                    {t("passivePerceptionOverride")}
                  </LabelWithHelp>
                  <Input
                    {...field}
                    value={field.value || ""}
                    id="passive-perception"
                    aria-invalid={fieldState.invalid}
                    aria-describedby={fieldState.error ? "passive-perception-error" : undefined}
                    placeholder={calculatePassivePerception().toString()}
                    type="number"
                    min={fieldBounds("passivePerception").min}
                    max={fieldBounds("passivePerception").max}
                  />
                  {fieldState.error && (
                    <FieldError
                      id="passive-perception-error"
                      errors={[fieldState.error]}
                    />
                  )}
                </Field>
              )}
            />

            {/* Warning si différent du calcul automatique */}
            {(() => {
              const currentValue = form.watch("stats.passivePerception") || 0;
              const calculatedValue = calculatePassivePerception();

              if (parseInt(currentValue) !== calculatedValue && parseInt(currentValue) !== 0) {
                return (
                  <div className="text-xs text-orange-600 dark:text-orange-400 p-2 bg-orange-600/10 rounded">
                    {t("passivePerceptionMismatch", { calculated: calculatedValue })}
                  </div>
                );
              }

              return null;
            })()}
          </div>
        </GeneralSectionCard>

        {/* Inspiration */}
        <Card
          className={`min-w-0 gap-3 p-4 md:px-6 ${SLOTS.tile}`}
          role="region"
          aria-labelledby="inspiration-heading-edit">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <h2
                id="inspiration-heading-edit"
                className={`text-xl sm:text-2xl font-semibold truncate ${accentColor}`}>
                {t("inspiration")}
              </h2>
              <CharacterFieldHelp
                field="inspiration"
                label={t("inspiration")}
              />
            </div>
            <Controller
              name="inspiration"
              control={form.control}
              render={({ field }) => (
                <div className="flex items-center gap-2">
                  {isSessionLaunched ? (
                    field.value ? (
                      <span className="text-sm font-medium">{t("inspirationActive")}</span>
                    ) : (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => field.onChange(true)}>
                        {t("inspirationAddButton")}
                      </Button>
                    )
                  ) : (
                    <span className="text-sm text-muted-foreground">
                      {field.value ? t("inspirationActive") : t("inspirationInactive")}
                    </span>
                  )}
                </div>
              )}
            />
          </div>
          {!isSessionLaunched && (
            <p
              className="text-xs text-muted-foreground"
              role="note">
              {t("inspirationSessionOnlyNote")}
            </p>
          )}
        </Card>

        {/* Épuisement */}
        <GeneralSectionCard
          headingId="exhaustion-heading-edit"
          title={t("exhaustion")}
          accentColor={accentColor}
          headingClassName="truncate"
          className={SLOTS.tile}>
          <Controller
            name="exhaustionLevel"
            control={form.control}
            render={({ field, fieldState }) => (
              <Field
                data-invalid={fieldState.invalid}
                orientation="vertical"
                className="flex-1">
                <LabelWithHelp
                  field="exhaustion"
                  htmlFor="exhaustion-level"
                  className="text-sm font-medium">
                  {t("exhaustionLevel")}
                </LabelWithHelp>
                <Select
                  value={field.value?.toString() || "0"}
                  onValueChange={(value) => field.onChange(parseInt(value))}
                  disabled={!isSessionLaunched}>
                  <SelectTrigger
                    id="exhaustion-level"
                    aria-disabled={!isSessionLaunched}>
                    <SelectValue placeholder={t("exhaustionLevel")}>
                      {field.value !== undefined && field.value !== null
                        ? `${t("level")} ${field.value}`
                        : t("exhaustionLevel")}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent position="item-aligned">
                    <SelectGroup>
                      {[0, 1, 2, 3, 4, 5, 6].map((level) => (
                        <SelectItem
                          key={level}
                          value={level.toString()}>
                          <div className="flex flex-col gap-1">
                            <span>
                              {t("level")} {level}
                            </span>
                            <span className="text-xs text-muted-foreground">{t(`exhaustionLevels.${level}`)}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
                {!isSessionLaunched && (
                  <p
                    className="text-xs text-muted-foreground"
                    role="note">
                    {t("exhaustionSessionOnlyNote")}
                  </p>
                )}
                {fieldState.error && <FieldError errors={[fieldState.error]} />}
              </Field>
            )}
          />
        </GeneralSectionCard>

        <ProficiencyBonusEditCard
          form={form}
          accentColor={accentColor}
          className={SLOTS.tile}
        />

        <SkillsEditCard
          form={form}
          accentColor={accentColor}
          className={SLOTS.skills}
        />

        {/* Caractéristiques */}
        <GeneralSectionCard
          headingId="character-characteristics-edit"
          title={t("characteristics")}
          titleHelp={
            <CharacterFieldHelp
              field="abilityScores"
              label={t("characteristics")}
            />
          }
          accentColor={accentColor}
          className={SLOTS.abilityScores}>
          <AbilityScoresEdit
            form={form}
            className="flex-1 content-evenly"
          />
        </GeneralSectionCard>

        <GeneralSectionCard
          headingId="character-savingthrows-edit"
          title={t("savingThrows")}
          titleHelp={
            <CharacterFieldHelp
              field="savingThrows"
              label={t("savingThrows")}
            />
          }
          accentColor={accentColor}
          className={SLOTS.savingThrows}>
          <SavingThrowsEdit
            form={form}
            accentColor={accentColor}
            className="flex-1 content-evenly"
          />
        </GeneralSectionCard>

        {/* Capacités et traits */}
        <AbilitiesUpdateSection
          className={`${GENERAL_BENTO_STACK_GAP_CLASS} ${SLOTS.abilities}`}
          title={t("abilitiesAndTraits")}
          form={form}
          fieldArrayName="abilities"
          fields={abilitiesFields}
          append={appendAbility}
          remove={removeAbility}
          accentColor={accentColor}
          abilityCounterMode="player"
          boundedClassName={GENERAL_ABILITIES_LIST_MAX_HEIGHT_CLASS}
        />

        {/* Maîtrises */}
        <GeneralSectionCard
          headingId="character-proficiencies-edit"
          title={t("proficiencies")}
          accentColor={accentColor}
          className={SLOTS.proficiencies}>
          <div className="grid flex-1 content-start gap-4 @lg:grid-cols-2 @4xl:grid-cols-3">
            {/* Languages */}
            <Controller
              name="stats.languages"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field
                  data-invalid={fieldState.invalid}
                  orientation="vertical">
                  <LabelWithHelp
                    field="languages"
                    htmlFor="proficiency-languages"
                    className="text-sm font-medium">
                    {t("languages")}
                  </LabelWithHelp>
                  <TagInput
                    id="proficiency-languages"
                    value={field.value || []}
                    onChange={field.onChange}
                    suggestions={t.raw("proficiencyOptions.languages")}
                    placeholder={t("languages")}
                    aria-invalid={fieldState.invalid}
                    aria-describedby={fieldState.error ? "proficiency-languages-error" : undefined}
                  />
                  {fieldState.error && (
                    <FieldError
                      id="proficiency-languages-error"
                      errors={[fieldState.error]}
                    />
                  )}
                </Field>
              )}
            />

            {/* Tools */}
            <Controller
              name="stats.tools"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field
                  data-invalid={fieldState.invalid}
                  orientation="vertical">
                  <LabelWithHelp
                    field="tools"
                    htmlFor="proficiency-tools"
                    className="text-sm font-medium">
                    {t("tools")}
                  </LabelWithHelp>
                  <TagInput
                    id="proficiency-tools"
                    value={field.value || []}
                    onChange={field.onChange}
                    suggestions={t.raw("proficiencyOptions.tools")}
                    placeholder={t("tools")}
                    aria-invalid={fieldState.invalid}
                    aria-describedby={fieldState.error ? "proficiency-tools-error" : undefined}
                  />
                  {fieldState.error && (
                    <FieldError
                      id="proficiency-tools-error"
                      errors={[fieldState.error]}
                    />
                  )}
                </Field>
              )}
            />

            {/* Weapons */}
            <Controller
              name="stats.weapons"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field
                  data-invalid={fieldState.invalid}
                  orientation="vertical">
                  <LabelWithHelp
                    field="weapons"
                    htmlFor="proficiency-weapons"
                    className="text-sm font-medium">
                    {t("weapons")}
                  </LabelWithHelp>
                  <TagInput
                    id="proficiency-weapons"
                    value={field.value || []}
                    onChange={field.onChange}
                    suggestions={t.raw("proficiencyOptions.weapons")}
                    placeholder={t("weapons")}
                    aria-invalid={fieldState.invalid}
                    aria-describedby={fieldState.error ? "proficiency-weapons-error" : undefined}
                  />
                  {fieldState.error && (
                    <FieldError
                      id="proficiency-weapons-error"
                      errors={[fieldState.error]}
                    />
                  )}
                </Field>
              )}
            />

            {/* Armors */}
            <Controller
              name="stats.armors"
              control={form.control}
              render={({ field, fieldState }) => (
                <Field
                  data-invalid={fieldState.invalid}
                  orientation="vertical">
                  <LabelWithHelp
                    field="armors"
                    htmlFor="proficiency-armors"
                    className="text-sm font-medium">
                    {t("armors")}
                  </LabelWithHelp>
                  <TagInput
                    id="proficiency-armors"
                    value={field.value || []}
                    onChange={field.onChange}
                    suggestions={t.raw("proficiencyOptions.armors")}
                    placeholder={t("armors")}
                    aria-invalid={fieldState.invalid}
                    aria-describedby={fieldState.error ? "proficiency-armors-error" : undefined}
                  />
                  {fieldState.error && (
                    <FieldError
                      id="proficiency-armors-error"
                      errors={[fieldState.error]}
                    />
                  )}
                </Field>
              )}
            />

            <div className="flex flex-col gap-2 @lg:col-span-full @4xl:col-span-2">
              <SensesUpdateSection
                form={form}
                accentColor={accentColor}
                embedded
              />
            </div>
          </div>
        </GeneralSectionCard>
      </div>
    </div>
  );
}
