"use client";

import type { ReactNode } from "react";
import { CharacterFieldHelp } from "@/components/character/fieldHelp/CharacterFieldHelp";
import { sheetHelpId } from "@/lib/characterFieldHelp";
import type { EvaluatedField } from "@/lib/rulesetEngine/types";

/**
 * Sheet help of a builder field, when its ruleset definition names one (`sheetHelp`): the same « ? » button and
 * popover as the character sheet, hidden with the user's preference. Nothing for a field without (or with an unknown)
 * sheet help.
 * @see FR-character-field-help, FR-ruleset-character-builder — Field
 */
export function builderFieldHelp(field: Pick<EvaluatedField, "label" | "sheetHelp">): ReactNode | undefined {
  const id = sheetHelpId(field.sheetHelp);
  // `undefined` (not an empty element) so the card keeps its plain title layout without help.
  return id ? (
    <CharacterFieldHelp
      field={id}
      label={field.label}
    />
  ) : undefined;
}
