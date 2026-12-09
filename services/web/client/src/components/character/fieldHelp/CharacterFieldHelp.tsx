"use client";

import type { ComponentProps, ReactNode } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { FieldHelp } from "@/components/ui/field-help";
import { characterFieldHelpRules, type CharacterFieldHelpId } from "@/lib/characterFieldHelp";
import { useFieldHelpShown } from "@/hooks/useFieldHelpShown";

interface CharacterFieldHelpProps {
  /** Help catalog entry of the field. */
  field: CharacterFieldHelpId;
  /** Visible label of the field (already translated): popover title and accessible name. */
  label: string;
  className?: string;
}

/**
 * Help button of a character sheet field: business explanation and technical rules. Renders
 * nothing when the user turned the help off in the profile preferences.
 * @see FR-character-field-help
 */
export function CharacterFieldHelp({ field, label, className }: CharacterFieldHelpProps) {
  const t = useTranslations("characterDetail.fieldHelp");
  const shown = useFieldHelpShown();

  if (!shown) return null;

  return (
    <FieldHelp
      title={label}
      buttonLabel={t("buttonLabel", { field: label })}
      description={t(`fields.${field}` as Parameters<typeof t>[0])}
      rulesTitle={t("rulesTitle")}
      rules={characterFieldHelpRules(field).map(({ key, values }) => t(key as Parameters<typeof t>[0], values))}
      className={className}
    />
  );
}

interface LabelWithHelpProps extends Omit<ComponentProps<"label">, "children"> {
  field: CharacterFieldHelpId;
  /** Visible label text, also used by the help. */
  children: string;
  /** Classes of the row holding the label and the « ? » button. */
  rowClassName?: string;
  /** Content shown after the label text inside the label (e.g. a unit). */
  suffix?: ReactNode;
  /** `false` on the repeated rows of a list, so only the first row carries the help. */
  showHelp?: boolean;
}

/**
 * A field `<label>` followed by its help button. The button stays outside the label, so clicking the
 * label still focuses the field and the label accessible name does not include the help.
 * @see FR-character-field-help
 */
export function LabelWithHelp({
  field,
  children,
  rowClassName,
  className,
  suffix,
  showHelp = true,
  ...props
}: LabelWithHelpProps) {
  return (
    <div className={cn("flex min-w-0 items-center gap-1", rowClassName)}>
      <label
        {...props}
        className={cn("min-w-0", className)}>
        {children}
        {suffix}
      </label>
      {showHelp && (
        <CharacterFieldHelp
          field={field}
          label={children}
        />
      )}
    </div>
  );
}
