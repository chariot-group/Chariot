"use client";

import * as React from "react";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "next/navigation";
import { Info, Loader2, Minus, Plus, RotateCw } from "lucide-react";
import { BuilderBreadcrumb } from "@/components/characterBuilder/BuilderBreadcrumb";
import { OPTION_CARD_BASE_CLASS, optionCardStateClass } from "@/components/characterBuilder/fields/optionCardState";
import { ConfirmDialog } from "@/components/layout/Sidebar/shared/ConfirmDialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  DIALOG_SECTIONED_CONTENT_CLASS,
  DIALOG_SECTION_BODY_CLASS,
  DIALOG_SECTION_FOOTER_CLASS,
  DIALOG_SECTION_HEADER_CLASS,
  DIALOG_SECTION_TITLE_CLASS,
} from "@/components/ui/dialog-sections";
import { FieldError } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import { NumberInput } from "@/components/ui/number-input";
import { SearchableSelect } from "@/components/ui/searchable-select";
import { Switch } from "@/components/ui/switch";
import { NameLabelField } from "@/components/dialogs/NameLabelField";
import { getDefaultCodexGameSystemFilter } from "@/constants/gameSystems";
import { createCharactersFromCodexSelectionsSettled } from "@/lib/codexBatchCharacterCreate";
import {
  ENCOUNTER_DIFFICULTIES,
  ENCOUNTER_LIMITS,
  TIER_COUNT_LIMITS,
  changeTierLayout,
  computeEncounterBudget,
  isValidLevel,
  isStepReachable,
  isValidPlayerCount,
  validateEncounterInputs,
  type EncounterDifficulty,
  type EncounterBudget,
  type EncounterInputs,
  type EncounterTier,
  type TierBudget,
  type TierCount,
} from "@/lib/encounterBuilder";
import { buildEncounterSelections, loadTierOptions, type TierOptions } from "@/lib/encounterProposals";
import { isNameLabelValid, isNameLabelValidationError } from "@/lib/nameLabel";
import { showToast } from "@/lib/toast";
import { TOAST_EMBEDDED_NAME_MAX_LENGTH, truncateForSidebarMenuLabel } from "@/lib/truncateForSidebarMenuLabel";
import type { BreadcrumbStep } from "@/lib/characterBuilder/builderNavigation";
import { cn } from "@/lib/utils";
import type { CodexMonsterItem } from "@/services/CodexService";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { selectSelectedCampaignId } from "@/store/slices/campaignContextSlice";
import { setOpenGroup } from "@/store/slices/groupSlice";
import type { Group } from "@/types/campaign";
import { formatChallengeRating } from "@/utils/challengeRating.utils";

const STEPS = ["players", "difficulty", "opponents", "monsters", "group"] as const;
type Step = (typeof STEPS)[number];

type Slots = Record<EncounterTier, (string | null)[]>;

const EMPTY_SLOTS: Slots = { adversary: [], minion: [], lieutenant: [], boss: [] };
const DEFAULT_TIERS: TierCount[] = [{ tier: "adversary", count: 3 }];

interface EncounterBuilderDialogProps {
  /** The element that opens the dialog (icon button with its tooltip). */
  children: React.ReactNode;
  onCreateGroup: (data: { label: string }) => Promise<Group>;
  onRefreshGroups: () => Promise<void>;
}

function parseNumber(value: string): number {
  return value.trim() === "" ? Number.NaN : Number(value);
}

function displayNumber(value: number): string | number {
  return Number.isNaN(value) ? "" : value;
}

function monsterName(monster: CodexMonsterItem, lang: string): string {
  const translation = monster.translations[lang];
  return [translation?.firstname, translation?.lastname].filter(Boolean).join(" ").trim();
}

function monsterCr(monster: CodexMonsterItem, lang: string): number | undefined {
  return monster.translations[lang]?.challenge?.challengeRating;
}

/** Signature of one tier: its options and slots are kept while it is unchanged. */
function tierKey({ tier, count, range }: TierBudget): string {
  return JSON.stringify([tier, count, range]);
}

/**
 * Step-by-step encounter builder: party and levels, difficulty, opponent tiers, community library monster per slot, group name.
 * Confirming creates the group then one NPC per slot.
 * @see FR-group-npc-encounter-builder
 */
export function EncounterBuilderDialog({ children, onCreateGroup, onRefreshGroups }: EncounterBuilderDialogProps) {
  const t = useTranslations("sidebar.encounterBuilder");
  const tSidebar = useTranslations("sidebar");
  const tCommon = useTranslations("common");
  const tZod = useTranslations("zodErrors");
  const lang = useLocale();
  const dispatch = useAppDispatch();
  const router = useRouter();
  const pathname = usePathname();
  const selectedCampaignId = useAppSelector(selectSelectedCampaignId);
  const id = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);

  const [open, setOpen] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [playerCount, setPlayerCount] = useState(4);
  const [sameLevel, setSameLevel] = useState(true);
  const [sharedLevel, setSharedLevel] = useState(1);
  const [levels, setLevels] = useState<number[]>([1, 1, 1, 1]);
  const [difficulty, setDifficulty] = useState<EncounterDifficulty>("moderate");
  const [tiers, setTiers] = useState<TierCount[]>(DEFAULT_TIERS);
  const [furthestStep, setFurthestStep] = useState(0);
  const [confirmCloseOpen, setConfirmCloseOpen] = useState(false);
  const [tierOptions, setTierOptions] = useState<TierOptions[] | null>(null);
  const [tierKeys, setTierKeys] = useState<Partial<Record<EncounterTier, string>>>({});
  const [optionsLoading, setOptionsLoading] = useState(false);
  const [optionsError, setOptionsError] = useState(false);
  const [slots, setSlots] = useState<Slots>(EMPTY_SLOTS);
  const [groupName, setGroupName] = useState("");
  const [labelServerError, setLabelServerError] = useState(false);
  const [isCreating, setIsCreating] = useState(false);

  const step: Step = STEPS[stepIndex];

  const playerLevels = useMemo(() => {
    if (!isValidPlayerCount(playerCount)) return [];
    return Array.from({ length: playerCount }, (_, index) =>
      sameLevel ? sharedLevel : (levels[index] ?? sharedLevel),
    );
  }, [playerCount, sameLevel, sharedLevel, levels]);

  const inputs: EncounterInputs = { playerLevels, difficulty, tiers };
  const inputErrors = validateEncounterInputs(inputs);
  const budget = inputErrors.length === 0 ? computeEncounterBudget(inputs) : null;

  const reset = () => {
    setStepIndex(0);
    setFurthestStep(0);
    setConfirmCloseOpen(false);
    setPlayerCount(4);
    setSameLevel(true);
    setSharedLevel(1);
    setLevels([1, 1, 1, 1]);
    setDifficulty("moderate");
    setTiers(DEFAULT_TIERS);
    setTierOptions(null);
    setTierKeys({});
    setOptionsLoading(false);
    setOptionsError(false);
    setSlots(EMPTY_SLOTS);
    setGroupName("");
    setLabelServerError(false);
    setIsCreating(false);
  };

  // Moving to another step moves focus to its heading.
  useEffect(() => {
    if (open) headingRef.current?.focus();
  }, [stepIndex, open]);

  /** Loads the options of the tiers that changed since the last load (all of them with `force`); keeps the others. */
  const loadOptions = async (currentBudget: EncounterBudget | null, force = false) => {
    if (!currentBudget) return;
    const changed = currentBudget.tiers.filter((entry) => force || tierKeys[entry.tier] !== tierKey(entry));
    const keptTiers = currentBudget.tiers.map(({ tier }) => tier);
    if (changed.length === 0) return;

    setOptionsLoading(true);
    setOptionsError(false);
    try {
      const partialBudget = { ...currentBudget, tiers: changed };
      const loaded = await loadTierOptions(partialBudget, {
        lang,
        gameSystem: getDefaultCodexGameSystemFilter() ?? undefined,
      });
      setTierOptions((previous) => [
        ...(previous ?? []).filter(
          (entry) => keptTiers.includes(entry.tier) && !changed.some(({ tier }) => tier === entry.tier),
        ),
        ...loaded,
      ]);
      setSlots((previous) => {
        const next = { ...EMPTY_SLOTS };
        for (const tier of keptTiers) {
          const changedEntry = changed.find((entry) => entry.tier === tier);
          next[tier] = changedEntry ? Array.from({ length: changedEntry.count }, () => null) : previous[tier];
        }
        return next;
      });
      setTierKeys((previous) => {
        const next: Partial<Record<EncounterTier, string>> = {};
        for (const entry of currentBudget.tiers) {
          next[entry.tier] = changed.includes(entry) ? tierKey(entry) : previous[entry.tier];
        }
        return next;
      });
    } catch (error) {
      console.error("Encounter community library options failed:", error);
      setOptionsError(true);
    } finally {
      setOptionsLoading(false);
    }
  };

  const monstersById = useMemo(() => {
    const map = new Map<string, CodexMonsterItem>();
    tierOptions?.forEach(({ monsters }) => monsters.forEach((monster) => map.set(monster._id, monster)));
    return map;
  }, [tierOptions]);

  const allSlotsFilled =
    budget !== null &&
    budget.tiers.every(
      (entry) =>
        tierKeys[entry.tier] === tierKey(entry) &&
        slots[entry.tier].length === entry.count &&
        slots[entry.tier].every(Boolean),
    );

  const playerCountValid = isValidPlayerCount(playerCount);
  const levelsValid = playerLevels.length > 0 && playerLevels.every(isValidLevel);
  const stepValid: Record<Step, boolean> = {
    players: playerCountValid && levelsValid,
    difficulty: true,
    opponents: inputErrors.length === 0,
    monsters: allSlotsFilled && !optionsLoading,
    group: isNameLabelValid(groupName) && allSlotsFilled,
  };

  /** A step can be opened when every step before it is valid and it was already reached (or is the next one). */
  const isReachable = (index: number) =>
    isStepReachable(
      index,
      stepIndex,
      furthestStep,
      STEPS.map((key) => stepValid[key]),
    );

  const goTo = (index: number) => {
    if (index !== stepIndex && !isReachable(index)) return;
    setStepIndex(index);
    setFurthestStep((previous) => Math.max(previous, index));
    if (STEPS[index] === "monsters" || STEPS[index] === "group") {
      void loadOptions(budget);
    }
  };

  const breadcrumbSteps: BreadcrumbStep[] = STEPS.map((key, index) => ({
    key,
    label: t(`steps.${key}.label`),
    state: index === stepIndex ? "current" : index <= furthestStep && stepValid[key] ? "complete" : "unvisited",
    reachable: index !== stepIndex && isReachable(index),
    errorCount: 0,
  }));

  // Every way of closing (Annuler, ×, Escape, click outside) asks for confirmation first.
  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      setOpen(true);
      return;
    }
    if (isCreating) return;
    setConfirmCloseOpen(true);
  };

  const handleConfirmClose = () => {
    setOpen(false);
    reset();
  };

  const handleUncheckSameLevel = (checked: boolean) => {
    if (!checked) setLevels(Array.from({ length: ENCOUNTER_LIMITS.maxPlayers }, () => sharedLevel));
    setSameLevel(checked);
  };

  const handleCreate = async () => {
    if (!budget || !stepValid.group) return;
    setIsCreating(true);
    try {
      const slotMonsters = budget.tiers.flatMap(({ tier }) =>
        slots[tier].map((monsterId) => monstersById.get(monsterId ?? "")).filter((m): m is CodexMonsterItem => !!m),
      );
      const selections = await buildEncounterSelections(slotMonsters, lang);

      let newGroup: Group;
      try {
        newGroup = await onCreateGroup({ label: groupName.trim() });
      } catch (error) {
        console.error("Error creating encounter group:", error);
        if (isNameLabelValidationError(error)) {
          setLabelServerError(true);
        } else {
          showToast(tCommon("errors.groupCreationFailed"), "error");
        }
        return;
      }

      const { created, failedCount } = await createCharactersFromCodexSelectionsSettled(
        selections,
        { groupId: newGroup._id },
        tZod,
      );
      if (failedCount > 0) {
        showToast(t("partialFailure", { count: failedCount }), "error");
      }

      await onRefreshGroups();
      dispatch(setOpenGroup(newGroup._id));
      if (selectedCampaignId && created[0]) {
        const localeSegment = pathname?.split("/")[1] || "fr";
        router.push(
          `/${localeSegment}/campaigns/${selectedCampaignId}/groups/${newGroup._id}/characters/${created[0]._id}`,
        );
      }
      showToast(
        tSidebar("groupCreatedSuccess", {
          name: truncateForSidebarMenuLabel(newGroup.label, TOAST_EMBEDDED_NAME_MAX_LENGTH),
        }),
        "success",
      );
      setOpen(false);
      reset();
    } catch (error) {
      console.error("Encounter creation failed:", error);
      showToast(t("createError"), "error");
    } finally {
      setIsCreating(false);
    }
  };

  const isLastStep = stepIndex === STEPS.length - 1;

  /** Chosen monster names per tier, with their count, even single (« Gobelin ×3, Loup ×1 »), for the summary of the last step. */
  const chosenMonsters = Object.fromEntries(
    (budget?.tiers ?? []).map(({ tier }) => {
      const counts = new Map<string, number>();
      slots[tier]
        .map((monsterId) => monstersById.get(monsterId ?? ""))
        .filter((monster): monster is CodexMonsterItem => !!monster)
        .forEach((monster) => {
          const name = monsterName(monster, lang);
          counts.set(name, (counts.get(name) ?? 0) + 1);
        });
      return [tier, [...counts].map(([name, n]) => `${name} ×${n}`).join(", ")];
    }),
  ) as Partial<Record<EncounterTier, string>>;

  /** Encounter summary shared by the Adversaires and Groupe steps (same title, same tier lines). */
  const renderSummary = (
    summaryBudget: EncounterBudget | null,
    { monstersByTier, live = false }: { monstersByTier?: Partial<Record<EncounterTier, string>>; live?: boolean } = {},
  ) => (
    <section
      aria-live={live ? "polite" : undefined}
      className="grid gap-2 text-sm">
      {summaryBudget ? (
        <>
          <h4 className="font-semibold text-foreground tabular-nums">
            {t("summaryHeading", { xp: summaryBudget.totalXp })}
          </h4>
          <ul className="grid gap-2 text-muted-foreground tabular-nums">
            {summaryBudget.tiers.map((entry) => {
              const { tier, count, perMonsterXp } = entry;
              // Once the options are loaded for this tier, show the range actually searched (possibly widened).
              const loadedRange =
                tierKeys[tier] === tierKey(entry)
                  ? tierOptions?.find((options) => options.tier === tier)?.range
                  : undefined;
              const range = loadedRange ?? entry.range;
              return (
                <li key={tier}>
                  <span>
                    {t("budgetTier", {
                      tier: t(`tier.${tier}`),
                      count,
                      xp: perMonsterXp,
                      minCr: formatChallengeRating(range.minCr),
                      maxCr: formatChallengeRating(range.maxCr),
                    })}
                  </span>
                  {monstersByTier?.[tier] ? (
                    <span className="block text-foreground">{monstersByTier[tier]}</span>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </>
      ) : (
        <p className="text-muted-foreground">{t("budgetUnavailable")}</p>
      )}
    </section>
  );
  const legendClass = "mb-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase";

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={handleOpenChange}>
        <DialogTrigger asChild>{children}</DialogTrigger>
        <DialogContent
          className={cn(DIALOG_SECTIONED_CONTENT_CLASS, "flex h-[min(40rem,90dvh)] flex-col sm:max-w-3xl")}
          aria-describedby={`${id}-help`}>
          <DialogHeader className={DIALOG_SECTION_HEADER_CLASS}>
            <DialogTitle className={cn(DIALOG_SECTION_TITLE_CLASS, "flex items-center gap-2")}>
              {t("title")}
              <span className="rounded-full bg-gray-middle-light px-2 py-0.5 text-xs font-medium text-muted-foreground">
                {t("beta")}
              </span>
            </DialogTitle>
          </DialogHeader>

          <div className="shrink-0 px-6 pt-4">
            <BuilderBreadcrumb
              steps={breadcrumbSteps}
              onSelect={(key) => goTo(STEPS.indexOf(key as Step))}
            />
          </div>

          <div
            className={cn(
              DIALOG_SECTION_BODY_CLASS,
              "flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto pr-4 scroll-smooth [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:cursor-pointer [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-scrollbar-thumb [&::-webkit-scrollbar-thumb]:hover:bg-scrollbar-thumb-hover [&::-webkit-scrollbar-track]:bg-scrollbar-track",
            )}>
            <div className="flex flex-col gap-1">
              <h3
                ref={headingRef}
                tabIndex={-1}
                className="text-lg font-semibold outline-none">
                {t(`steps.${step}.label`)}
              </h3>
              <p
                id={`${id}-help`}
                className="text-sm text-muted-foreground">
                {step === "players" ? t("description") : t(`steps.${step}.help`)}
              </p>
            </div>

            {step === "players" ? (
              <div className="grid gap-6">
                <div className="grid max-w-xs gap-2">
                  <Label htmlFor={`${id}-players`}>{t("playerCountLabel")}</Label>
                  <NumberInput
                    id={`${id}-players`}
                    min={ENCOUNTER_LIMITS.minPlayers}
                    max={ENCOUNTER_LIMITS.maxPlayers}
                    digitsOnly
                    value={displayNumber(playerCount)}
                    aria-invalid={!playerCountValid || undefined}
                    aria-describedby={!playerCountValid ? `${id}-players-error` : undefined}
                    onChange={(event) => setPlayerCount(parseNumber(event.target.value))}
                  />
                  {!playerCountValid ? (
                    <FieldError id={`${id}-players-error`}>
                      {t("errors.playerCount", { min: ENCOUNTER_LIMITS.minPlayers, max: ENCOUNTER_LIMITS.maxPlayers })}
                    </FieldError>
                  ) : null}
                </div>
                {playerLevels.length > 0 ? (
                  <div className="grid gap-4">
                    <div className="flex items-center gap-3">
                      <Switch
                        id={`${id}-same-level`}
                        checked={sameLevel}
                        onCheckedChange={handleUncheckSameLevel}
                      />
                      <Label
                        htmlFor={`${id}-same-level`}
                        className="cursor-pointer">
                        {t("sameLevelLabel")}
                      </Label>
                    </div>
                    {sameLevel ? (
                      <div className="grid max-w-xs gap-2">
                        <Label htmlFor={`${id}-shared-level`}>{t("sharedLevelLabel")}</Label>
                        <NumberInput
                          id={`${id}-shared-level`}
                          min={ENCOUNTER_LIMITS.minLevel}
                          max={ENCOUNTER_LIMITS.maxLevel}
                          digitsOnly
                          value={displayNumber(sharedLevel)}
                          aria-invalid={!levelsValid || undefined}
                          aria-describedby={!levelsValid ? `${id}-levels-error` : undefined}
                          onChange={(event) => setSharedLevel(parseNumber(event.target.value))}
                        />
                      </div>
                    ) : (
                      <fieldset>
                        <legend className={legendClass}>{t("levelsLegend")}</legend>
                        <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
                          {playerLevels.map((level, index) => (
                            <div
                              key={index}
                              className="grid gap-2">
                              <Label htmlFor={`${id}-level-${index}`}>
                                {t("playerLevelLabel", { letter: String.fromCharCode(65 + index) })}
                              </Label>
                              <NumberInput
                                id={`${id}-level-${index}`}
                                min={ENCOUNTER_LIMITS.minLevel}
                                max={ENCOUNTER_LIMITS.maxLevel}
                                digitsOnly
                                value={displayNumber(level)}
                                aria-invalid={!isValidLevel(level) || undefined}
                                aria-describedby={!isValidLevel(level) ? `${id}-levels-error` : undefined}
                                onChange={(event) =>
                                  setLevels((previous) => {
                                    const next = [...previous];
                                    next[index] = parseNumber(event.target.value);
                                    return next;
                                  })
                                }
                              />
                            </div>
                          ))}
                        </div>
                      </fieldset>
                    )}
                    {!levelsValid ? (
                      <FieldError id={`${id}-levels-error`}>
                        {t("errors.playerLevel", { min: ENCOUNTER_LIMITS.minLevel, max: ENCOUNTER_LIMITS.maxLevel })}
                      </FieldError>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ) : null}

            {step === "difficulty" ? (
              <fieldset>
                <legend className="sr-only">{t("steps.difficulty.label")}</legend>
                <div className="grid gap-3 sm:grid-cols-3">
                  {ENCOUNTER_DIFFICULTIES.map((value) => {
                    const checked = difficulty === value;
                    return (
                      <label
                        key={value}
                        className={cn(
                          OPTION_CARD_BASE_CLASS,
                          "flex cursor-pointer flex-col justify-start gap-1 py-3",
                          optionCardStateClass({ checked }),
                        )}>
                        <input
                          type="radio"
                          name={`${id}-difficulty`}
                          value={value}
                          checked={checked}
                          onChange={() => setDifficulty(value)}
                          className="sr-only"
                        />
                        <span className="text-sm font-semibold">{t(`difficulty.${value}.label`)}</span>
                        <span className="text-xs text-muted-foreground">{t(`difficulty.${value}.description`)}</span>
                      </label>
                    );
                  })}
                </div>
                <p className="mt-4 flex items-start gap-2 text-sm text-muted-foreground">
                  <Info
                    className="mt-0.5 size-4 shrink-0"
                    aria-hidden="true"
                  />
                  {t("difficultyNote")}
                </p>
              </fieldset>
            ) : null}

            {step === "opponents" ? (
              <div className="grid gap-6">
                <fieldset>
                  <legend className={legendClass}>{t("tiersLegend")}</legend>
                  <div className="grid gap-4 sm:grid-cols-3">
                    {tiers.map(({ tier, count }, index) => {
                      const { min, max } = TIER_COUNT_LIMITS[tier];
                      const invalid = inputErrors.includes(`count:${tier}`);
                      const errorId = `${id}-tier-${tier}-error`;
                      return (
                        <div
                          key={tier}
                          className="grid content-start gap-2">
                          <Label htmlFor={`${id}-tier-${tier}`}>{t(`tier.${tier}`)}</Label>
                          <NumberInput
                            id={`${id}-tier-${tier}`}
                            min={min}
                            max={max}
                            digitsOnly
                            value={displayNumber(count)}
                            aria-invalid={invalid || undefined}
                            aria-describedby={invalid ? errorId : undefined}
                            onChange={(event) => {
                              const next = [...tiers];
                              next[index] = { tier, count: parseNumber(event.target.value) };
                              setTiers(next);
                            }}
                          />
                          {invalid ? <FieldError id={errorId}>{t("errors.tierCount", { min, max })}</FieldError> : null}
                        </div>
                      );
                    })}
                  </div>
                </fieldset>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={tiers.length >= ENCOUNTER_LIMITS.maxTiers}
                    onClick={() => setTiers(changeTierLayout(tiers, 1))}>
                    <Plus aria-hidden="true" />
                    {t("addTier")}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={tiers.length <= 1}
                    onClick={() => setTiers(changeTierLayout(tiers, -1))}>
                    <Minus aria-hidden="true" />
                    {t("removeTier")}
                  </Button>
                </div>
                {renderSummary(budget, { live: true })}
              </div>
            ) : null}

            {step === "monsters" ? (
              <div
                aria-busy={optionsLoading || undefined}
                className="grid gap-6">
                {optionsLoading ? (
                  <p
                    role="status"
                    className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Loader2
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                    {t("loadingOptions")}
                  </p>
                ) : optionsError ? (
                  <div
                    role="alert"
                    className="flex flex-wrap items-center gap-3 text-sm text-destructive">
                    {t("optionsError")}
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => void loadOptions(budget)}>
                      <RotateCw aria-hidden="true" />
                      {t("retry")}
                    </Button>
                  </div>
                ) : budget && tierOptions ? (
                  budget.tiers.map(({ tier, count }) => {
                    const options = tierOptions.find((entry) => entry.tier === tier);
                    const selectOptions = (options?.monsters ?? []).map((monster) => ({
                      value: monster._id,
                      label: monsterName(monster, lang) || t("unknownMonster"),
                      description: t("crOption", { cr: formatChallengeRating(monsterCr(monster, lang)) }),
                    }));
                    return (
                      <fieldset key={tier}>
                        <legend className={legendClass}>
                          {t("tierSlotsHeading", {
                            tier: t(`tier.${tier}`),
                            count,
                            minCr: formatChallengeRating(options?.range.minCr),
                            maxCr: formatChallengeRating(options?.range.maxCr),
                          })}
                        </legend>
                        {selectOptions.length === 0 ? (
                          <p
                            role="status"
                            className="flex items-start gap-2 text-sm text-muted-foreground">
                            <Info
                              className="mt-0.5 size-4 shrink-0 text-white/60"
                              aria-hidden="true"
                            />
                            {t("noOptions")}
                          </p>
                        ) : (
                          <div className="grid gap-4 sm:grid-cols-2">
                            {Array.from({ length: count }, (_, slot) => {
                              const labelId = `${id}-slot-${tier}-${slot}-label`;
                              return (
                                <div
                                  key={slot}
                                  className="grid gap-2">
                                  <span
                                    id={labelId}
                                    className="text-sm font-medium">
                                    {t("slotLabel", { tier: t(`tierSingular.${tier}`), index: slot + 1 })}
                                  </span>
                                  <SearchableSelect
                                    floating
                                    selectTrigger
                                    aria-labelledby={labelId}
                                    value={slots[tier][slot] ?? null}
                                    options={selectOptions}
                                    placeholder={t("slotPlaceholder")}
                                    searchPlaceholder={t("slotSearchPlaceholder")}
                                    emptyText={t("slotEmpty")}
                                    onChange={(monsterId) =>
                                      setSlots((previous) => {
                                        const next = [...previous[tier]];
                                        next[slot] = monsterId;
                                        return { ...previous, [tier]: next };
                                      })
                                    }
                                  />
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </fieldset>
                    );
                  })
                ) : null}
              </div>
            ) : null}

            {step === "group" ? (
              <div className="grid gap-6">
                <NameLabelField
                  id={`${id}-group-name`}
                  label={tSidebar("groupName")}
                  placeholder={tSidebar("groupNamePlaceholder")}
                  value={groupName}
                  onChange={(value) => {
                    setGroupName(value);
                    setLabelServerError(false);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && stepValid.group && !isCreating) {
                      event.preventDefault();
                      void handleCreate();
                    }
                  }}
                  disabled={isCreating}
                  serverError={labelServerError}
                />
                {renderSummary(budget, { monstersByTier: chosenMonsters })}
              </div>
            ) : null}
          </div>

          <DialogFooter
            className={cn(DIALOG_SECTION_FOOTER_CLASS, "flex-row justify-between gap-2 sm:justify-between")}>
            <Button
              type="button"
              variant="destructive"
              disabled={isCreating}
              onClick={() => setConfirmCloseOpen(true)}>
              {tCommon("cancel")}
            </Button>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="secondary"
                disabled={stepIndex === 0 || isCreating}
                onClick={() => goTo(stepIndex - 1)}>
                {t("previous")}
              </Button>
              {isLastStep ? (
                <Button
                  type="button"
                  aria-busy={isCreating || undefined}
                  disabled={!stepValid.group || isCreating}
                  onClick={() => void handleCreate()}>
                  {isCreating ? (
                    <Loader2
                      className="animate-spin"
                      aria-hidden="true"
                    />
                  ) : null}
                  {t("create")}
                </Button>
              ) : (
                <Button
                  type="button"
                  disabled={!stepValid[step]}
                  onClick={() => goTo(stepIndex + 1)}>
                  {t("next")}
                </Button>
              )}
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={confirmCloseOpen}
        onOpenChange={setConfirmCloseOpen}
        title={t("closeConfirmTitle")}
        description={t("closeConfirmDescription")}
        confirmLabel={t("closeConfirmAction")}
        cancelLabel={t("closeConfirmCancel")}
        destructive
        onConfirm={handleConfirmClose}
      />
    </>
  );
}
