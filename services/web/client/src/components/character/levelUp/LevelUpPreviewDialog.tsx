"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, ArrowRight, Check, Loader2, Plus, RefreshCw } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SCROLLBAR_CLASS } from "@/components/ui/scrollbar";
import { cn } from "@/lib/utils";
import rulesetService from "@/services/RulesetService";
import levelUpService, { resolveLevelUpRuleset, type LevelUpStatus } from "@/services/LevelUpService";
import { planLevelUp, type LevelUpPlan } from "@/lib/characterBuilder/levelUpPreview";
import { answersFromSheet, type SheetImportIgnored } from "@/lib/characterBuilder/sheetImport";
import { LevelUpUncertainNote } from "@/components/character/levelUp/LevelUpUncertainNote";
import type { LevelUpChange } from "@/lib/characterBuilder/levelUpGains";
import { RULESET_DEFAULT_LOCALE, RULESET_LOCALES, type RulesetLocale } from "@/lib/rulesetEngine/types";
import type { Player } from "@/types/character";

type Section = "level" | "hitPoints" | "statistics" | "features" | "proficiencies" | "spells";
const SECTIONS: Section[] = ["level", "hitPoints", "features", "spells", "statistics", "proficiencies"];

const PROFICIENCY_LISTS = ["languages", "armors", "weapons", "tools", "senses", "resistances", "immunities"];

/** Preview section of a change. */
export function sectionOf(change: LevelUpChange): Section {
  if (change.kind === "add" || change.kind === "duplicate") {
    if (change.list === "class") return "level";
    if (change.list === "spells") return "spells";
    if (change.list === "abilities" || change.list === "actions") return "features";
    return PROFICIENCY_LISTS.includes(change.list) ? "proficiencies" : "features";
  }
  const { path } = change;
  if (path === "progression.level" || path.startsWith("class.")) return "level";
  if (path === "stats.maxHitPoints" || path === "stats.currentHitPoints") return "hitPoints";
  if (path.startsWith("spellcasting.")) return "spells";
  if (path.startsWith("abilities.") || path.startsWith("actions.")) return "features";
  if (path.startsWith("stats.masteries.") || path.startsWith("stats.senses.")) return "proficiencies";
  return "statistics";
}

type LevelUpPreviewDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  character: Player;
  status: LevelUpStatus;
  /** The updated character once applied. */
  onApplied: (updated: Player) => void;
  /** Reopens the builder on the draft (when the draft no longer fills the level pages). */
  onResume: () => void;
  /** Element focused when the dialog closes (the split button arrow). */
  returnFocusRef?: React.RefObject<HTMLButtonElement | null>;
};

const toRulesetLocale = (locale: string): RulesetLocale =>
  (RULESET_LOCALES as readonly string[]).includes(locale) ? (locale as RulesetLocale) : RULESET_DEFAULT_LOCALE;

/**
 * « Valider le niveau n+1 »: what the level changes on the sheet (« before → after », « + added », hand-edited values
 * kept and flagged), then the level-up applied in one save; on failure nothing changes and the error offers retry.
 * @see FR-character-level-up-draft — Applying
 */
export function LevelUpPreviewDialog({
  open,
  onOpenChange,
  character,
  status,
  onApplied,
  onResume,
  returnFocusRef,
}: LevelUpPreviewDialogProps) {
  const tLevelUp = useTranslations("characterDetail.levelUp");
  const tPreview = useTranslations("characterDetail.levelUp.preview");
  const tGeneral = useTranslations("characterDetail.player.general");
  const locale = toRulesetLocale(useLocale());
  const [plan, setPlan] = useState<LevelUpPlan | null>(null);
  /** Sheet values the rules do not know, when the base was rebuilt from the sheet. */
  const [ignored, setIgnored] = useState<SheetImportIgnored[]>([]);
  const fromSheet = status.answersSource === "sheet";
  const [loadFailed, setLoadFailed] = useState(false);
  const [applying, setApplying] = useState(false);
  const [applyFailed, setApplyFailed] = useState(false);
  const [token, setToken] = useState(0);

  const baseLevel = status.characterLevel;
  // Stored answers of the current level, or the base rebuilt from the sheet and kept by the draft.
  const baseAnswers = status.builderAnswers ?? status.draft?.baseAnswers ?? null;
  const level = baseLevel + 1;

  useEffect(() => {
    if (!open || !status.draft || !baseAnswers) return;
    let cancelled = false;
    setPlan(null);
    setLoadFailed(false);
    setApplyFailed(false);
    (async () => {
      const resolved = await resolveLevelUpRuleset(status);
      if (!resolved) throw new Error("ruleset");
      const [ruleset, entries] = await Promise.all([
        rulesetService.getRuleset(resolved._id),
        rulesetService.getCatalog(resolved._id),
      ]);
      if (cancelled) return;
      if (fromSheet) {
        const rebuilt = answersFromSheet({
          ruleset,
          entries,
          sheet: character as unknown as Record<string, unknown>,
          locale,
          level: baseLevel,
        });
        setIgnored(rebuilt.ok ? rebuilt.ignored : []);
      }
      setPlan(
        planLevelUp({
          ruleset,
          entries,
          locale,
          savedAnswers: baseAnswers,
          draftAnswers: status.draft?.answers ?? {},
          baseLevel,
          character,
        }),
      );
    })().catch(() => !cancelled && setLoadFailed(true));
    return () => {
      cancelled = true;
    };
  }, [open, status, baseAnswers, fromSheet, character, locale, baseLevel, token]);

  const label = useCallback(
    (path: string): string => {
      const parts = path.split(".");
      const last = parts[parts.length - 1];
      if (path === "progression.level") return tPreview("fields.level");
      if (parts[0] === "class") {
        const name = parts.slice(1, -1).join(".");
        return last === "subclass" ? tPreview("fields.subclass", { name }) : tPreview("fields.classLevel", { name });
      }
      if (path.startsWith("stats.abilityScores.")) return tGeneral(`abilities.${last}`);
      if (path.startsWith("stats.masteriesAbility."))
        return tPreview("fields.savingThrow", { ability: tGeneral(`abilities.${last}`) });
      if (path.startsWith("stats.masteries.")) return tGeneral(`skillNames.${last}`);
      if (path.startsWith("stats.speed.")) return tPreview(`fields.speed.${last}`);
      if (parts[0] === "spellcasting") {
        const className = parts[1];
        if (parts[2] === "slots") return tPreview("fields.slots", { level: last, className });
        return tPreview(`fields.${last}`, { className });
      }
      if (path.startsWith("abilities.") || path.startsWith("actions.") || path.startsWith("stats.senses."))
        return parts.slice(path.startsWith("stats.") ? 2 : 1).join(".");
      return tPreview(`fields.${last}`);
    },
    [tPreview, tGeneral],
  );

  const value = useCallback(
    (raw: unknown) => {
      if (typeof raw === "boolean") return raw ? tPreview("yes") : tPreview("no");
      if (raw === null || raw === undefined || raw === "") return "—";
      if (typeof raw === "object") return tPreview("updated");
      return String(raw);
    },
    [tPreview],
  );

  const grouped = useMemo(() => {
    if (!plan?.ok) return [];
    return SECTIONS.map((section) => ({
      section,
      changes: plan.gains.changes.filter((change) => sectionOf(change) === section),
    })).filter((group) => group.changes.length);
  }, [plan]);

  const apply = async () => {
    if (!plan?.ok || applying) return;
    setApplying(true);
    setApplyFailed(false);
    try {
      const updated = await levelUpService.apply(character._id, {
        baseLevel,
        builderAnswers: plan.builderAnswers,
        sheet: plan.gains.sheet,
      });
      onApplied(updated);
      onOpenChange(false);
    } catch {
      setApplyFailed(true);
    } finally {
      setApplying(false);
    }
  };

  const renderChange = (change: LevelUpChange, index: number) => {
    if (change.kind === "add" || change.kind === "duplicate") {
      return (
        <li
          key={index}
          className="flex items-start gap-2">
          <Plus
            className="mt-0.5 size-4 shrink-0 text-primary-light"
            aria-hidden="true"
          />
          <span className={cn(change.kind === "duplicate" && "text-muted-foreground")}>
            <span className="sr-only">{tPreview(change.kind === "add" ? "added" : "duplicate")} : </span>
            {change.name}
            {change.kind === "duplicate" ? (
              <span className="block text-xs">{tPreview("duplicateHint")}</span>
            ) : null}
          </span>
        </li>
      );
    }
    if (change.kind === "kept") {
      return (
        <li
          key={index}
          className="flex items-start gap-2">
          <AlertCircle
            className="mt-0.5 size-4 shrink-0 text-yellow"
            aria-hidden="true"
          />
          <span>
            <span className="font-medium text-white">{label(change.path)}</span>{" "}
            <span className="text-muted-foreground">
              {tPreview("kept", { current: value(change.current), suggested: value(change.suggested) })}
            </span>
          </span>
        </li>
      );
    }
    return (
      <li
        key={index}
        className="flex items-start gap-2">
        <ArrowRight
          className="mt-0.5 size-4 shrink-0 text-primary-light"
          aria-hidden="true"
        />
        <span>
          <span className="font-medium text-white">{label(change.path)}</span>{" "}
          <span className="text-muted-foreground">
            {tPreview("fromTo", { from: value(change.from), to: value(change.to) })}
          </span>
        </span>
      </li>
    );
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => !applying && onOpenChange(next)}>
      <DialogContent
        className="flex max-h-[85dvh] flex-col rounded-[15px] bg-card sm:max-w-lg"
        onCloseAutoFocus={(event) => {
          if (returnFocusRef?.current) {
            event.preventDefault();
            returnFocusRef.current.focus();
          }
        }}>
        <DialogHeader>
          <DialogTitle>{tPreview("title", { level })}</DialogTitle>
          <DialogDescription>{tPreview("description")}</DialogDescription>
        </DialogHeader>
        {fromSheet ? <LevelUpUncertainNote ignored={ignored} /> : null}

        <div
          className={cn("-mx-6 min-h-0 flex-1 overflow-y-auto px-6", SCROLLBAR_CLASS)}
          aria-busy={!plan && !loadFailed}>
          {loadFailed ? (
            <p
              role="alert"
              className="flex items-center gap-2 text-sm text-destructive">
              <AlertCircle
                className="size-4 shrink-0"
                aria-hidden="true"
              />
              {tPreview("loadError")}
            </p>
          ) : !plan ? (
            <p
              role="status"
              className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2
                className="size-4 animate-spin"
                aria-hidden="true"
              />
              {tPreview("loading")}
            </p>
          ) : !plan.ok ? (
            <p
              role="alert"
              className="text-sm text-white">
              {tPreview("incomplete")}
            </p>
          ) : (
            <div className="flex flex-col gap-4">
              {grouped.map(({ section, changes }) => (
                <section
                  key={section}
                  aria-labelledby={`level-up-section-${section}`}
                  className="flex flex-col gap-2">
                  <h3
                    id={`level-up-section-${section}`}
                    className="text-sm font-semibold text-primary-light">
                    {tPreview(`sections.${section}`)}
                  </h3>
                  <ul className="flex flex-col gap-1.5 text-sm">{changes.map(renderChange)}</ul>
                </section>
              ))}
            </div>
          )}
          {applyFailed ? (
            <p
              role="alert"
              className="mt-4 flex items-center gap-2 text-sm text-destructive">
              <AlertCircle
                className="size-4 shrink-0"
                aria-hidden="true"
              />
              {tPreview("applyError")}
            </p>
          ) : null}
        </div>

        <DialogFooter>
          <DialogClose asChild>
            <Button
              type="button"
              variant="secondary"
              disabled={applying}>
              {tPreview("cancel")}
            </Button>
          </DialogClose>
          {loadFailed ? (
            <Button
              type="button"
              variant="secondary"
              onClick={() => setToken((value) => value + 1)}>
              <RefreshCw aria-hidden="true" />
              {tPreview("retry")}
            </Button>
          ) : plan && !plan.ok ? (
            <Button
              type="button"
              variant="accent"
              onClick={onResume}>
              {tLevelUp("resume", { level })}
            </Button>
          ) : (
            <Button
              type="button"
              variant="accent"
              disabled={!plan?.ok || applying}
              onClick={() => void apply()}>
              {applying ? (
                <Loader2
                  className="animate-spin"
                  aria-hidden="true"
                />
              ) : (
                <Check aria-hidden="true" />
              )}
              {applyFailed ? tPreview("retry") : tPreview("confirm", { level })}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
