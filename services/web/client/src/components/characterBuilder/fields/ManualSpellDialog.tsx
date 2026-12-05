"use client";

import {
  DIALOG_SECTIONED_CONTENT_CLASS,
  DIALOG_SECTION_BODY_CLASS,
  DIALOG_SECTION_FOOTER_CLASS,
  DIALOG_SECTION_HEADER_CLASS,
  DIALOG_SECTION_TITLE_CLASS,
} from "@/components/ui/dialog-sections";
import { SCROLLBAR_CLASS } from "@/components/ui/scrollbar";
import { cn } from "@/lib/utils";
import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import SpellEditForm from "@/components/character/tabContents/magic/form/SpellEditForm";
import type { Character, Spell } from "@/types/character";

/**
 * Manual spell entry of the builder: the Magic tab spell fields (`SpellEditForm`) on a local form.
 * Saving returns the spell, cancelling returns nothing.
 * @see FR-ruleset-character-builder — Web builder UI (Spells, lot B)
 */
export function ManualSpellDialog({
  open,
  initialSpell,
  defaultLevel,
  attackBonus,
  onOpenChange,
  onSave,
}: {
  open: boolean;
  initialSpell?: Partial<Spell>;
  defaultLevel: number;
  attackBonus: number;
  onOpenChange: (open: boolean) => void;
  onSave: (spell: Partial<Spell>) => void;
}) {
  const t = useTranslations("characterBuilder.spells");
  const form = useForm<Character>({ defaultValues: { spellcasting: [] } as unknown as Character });
  const name = useWatch({ control: form.control, name: "spellcasting.0.spells.0.name" as never }) as unknown;

  useEffect(() => {
    if (!open) return;
    form.reset({
      spellcasting: [{ spells: [{ name: "", level: defaultLevel, components: [], ...initialSpell }] }],
    } as unknown as Character);
  }, [open, initialSpell, defaultLevel, form]);

  const canSave = typeof name === "string" && name.trim() !== "";

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(DIALOG_SECTIONED_CONTENT_CLASS, "flex max-h-[90dvh] flex-col sm:max-w-2xl")}
        aria-describedby={undefined}>
        <DialogHeader className={DIALOG_SECTION_HEADER_CLASS}>
          <DialogTitle className={cn(DIALOG_SECTION_TITLE_CLASS, "text-primary-light")}>
            {initialSpell ? t("manualEditTitle") : t("manualTitle")}
          </DialogTitle>
        </DialogHeader>
        <form
          id="builder-manual-spell"
          className={cn(DIALOG_SECTION_BODY_CLASS, "min-h-0 flex-1 overflow-y-auto", SCROLLBAR_CLASS)}
          onSubmit={(event) => {
            event.preventDefault();
            event.stopPropagation();
            if (!canSave) return;
            onSave(form.getValues("spellcasting.0.spells.0" as never) as Partial<Spell>);
          }}>
          {open ? (
            <SpellEditForm
              form={form}
              spellcastingIndex={0}
              spellIndex={0}
              idPrefix="builder-manual-spell"
              isInnate={false}
              attackBonus={attackBonus}
            />
          ) : null}
        </form>
        <DialogFooter className={DIALOG_SECTION_FOOTER_CLASS}>
          <Button
            type="button"
            variant="secondary"
            onClick={() => onOpenChange(false)}>
            {t("cancel")}
          </Button>
          <Button
            type="submit"
            form="builder-manual-spell"
            variant="accent"
            disabled={!canSave}>
            {t("save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
