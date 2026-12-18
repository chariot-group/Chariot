import { Controller, UseFormReturn, FieldValues } from "react-hook-form";
import { Field, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { abilityHelpId, fieldBounds } from "@/lib/characterFieldHelp";
import { CharacterFieldHelp } from "@/components/character/fieldHelp/CharacterFieldHelp";

interface AbilityScoresEditProps {
  form: UseFormReturn<FieldValues>;
  className?: string;
}

export default function AbilityScoresEdit({ form, className }: AbilityScoresEditProps) {
  const t = useTranslations("characterDetail.player.general");

  const abilityScores = [
    { key: "strength", label: t("abilities.strength") },
    { key: "dexterity", label: t("abilities.dexterity") },
    { key: "constitution", label: t("abilities.constitution") },
    { key: "intelligence", label: t("abilities.intelligence") },
    { key: "wisdom", label: t("abilities.wisdom") },
    { key: "charisma", label: t("abilities.charisma") },
  ] as const;

  return (
    <div className={cn("grid grid-cols-1 sm:grid-cols-2 gap-2", className)}>
      {abilityScores.map(({ key, label }) => (
        <Controller
          key={key}
          name={`stats.abilityScores.${key}`}
          control={form.control}
          render={({ field, fieldState }) => {
            const score = field.value || 10;
            const modifier = Math.floor((score - 10) / 2);
            const modifierText = modifier >= 0 ? `+${modifier}` : `${modifier}`;

            return (
              <Field
                data-invalid={fieldState.invalid}
                orientation="vertical">
                <div className="grid grid-cols-2 items-baseline">
                  <div className="truncate">
                    <div className="flex min-w-0 items-center gap-1">
                      <label
                        htmlFor={`ability-${key}`}
                        className="min-w-0 truncate text-sm font-medium">
                        {label}
                      </label>
                      {abilityHelpId(key) && (
                        <CharacterFieldHelp
                          field={abilityHelpId(key)!}
                          label={label}
                        />
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Input
                        {...field}
                        value={field.value || ""}
                        id={`ability-${key}`}
                        type="number"
                        {...fieldBounds("abilityScores")}
                        className="flex-1 px-1"
                        aria-invalid={fieldState.invalid}
                        aria-describedby={fieldState.error ? `ability-${key}-error` : undefined}
                        placeholder={t("abilityScorePlaceholder")}
                      />
                    </div>
                  </div>
                  <div className="flex flex-col min-w-10 items-center gap-3">
                    <label className="text-xs text-muted-foreground leading-none">{t("abilityBonus")}</label>
                    <span className="text-sm font-bold text-center leading-tight">{modifierText}</span>
                  </div>
                  {fieldState.error && (
                    <FieldError
                      id={`ability-${key}-error`}
                      errors={[fieldState.error]}
                    />
                  )}
                </div>
              </Field>
            );
          }}
        />
      ))}
    </div>
  );
}
