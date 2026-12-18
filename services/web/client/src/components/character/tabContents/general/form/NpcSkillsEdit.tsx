import { Controller, UseFormReturn, FieldValues } from "react-hook-form";
import { Input } from "@/components/ui/input";
import { useTranslations } from "next-intl";
import { SKILL_ICONS } from "@/components/character/skillIcons";
import { CharacterFieldHelp } from "@/components/character/fieldHelp/CharacterFieldHelp";
import { skillHelpId } from "@/lib/characterFieldHelp";

interface NpcSkillsEditProps {
  form: UseFormReturn<FieldValues>;
}

export default function NpcSkillsEdit({ form }: NpcSkillsEditProps) {
  const t = useTranslations("characterDetail.player.general");

  // Compétences et caractéristique associée (icônes : SKILL_ICONS, partagées avec le builder)
  const skills = [
    { key: "athletics", ability: "strength" },
    { key: "acrobatics", ability: "dexterity" },
    { key: "sleightHand", ability: "dexterity" },
    { key: "stealth", ability: "dexterity" },
    { key: "arcana", ability: "intelligence" },
    { key: "history", ability: "intelligence" },
    { key: "investigation", ability: "intelligence" },
    { key: "nature", ability: "intelligence" },
    { key: "religion", ability: "intelligence" },
    { key: "animalHandling", ability: "wisdom" },
    { key: "insight", ability: "wisdom" },
    { key: "medicine", ability: "wisdom" },
    { key: "perception", ability: "wisdom" },
    { key: "survival", ability: "wisdom" },
    { key: "deception", ability: "charisma" },
    { key: "intimidation", ability: "charisma" },
    { key: "performance", ability: "charisma" },
    { key: "persuasion", ability: "charisma" },
  ] as const;

  return (
    <div className="grid flex-1 content-between grid-cols-1 @sm:grid-cols-2 @xl:grid-cols-3 gap-2">
      {skills.map(({ key, ability }) => {
        const Icon = SKILL_ICONS[key];
        const abilityScore = form.watch(`stats.abilityScores.${ability}`) || 10;
        const abilityModifier = Math.floor((abilityScore - 10) / 2);

        return (
          <Controller
            key={key}
            name={`stats.skills.${key}`}
            control={form.control}
            render={({ field }) => (
              <div className="min-w-0 rounded-[10px] p-2 transition-colors hover:bg-gray-middle-light/50">
                <div className="grid grid-cols-[auto_minmax(0,1fr)_5rem] items-center gap-2">
                  <Icon
                    className="w-5 h-5 shrink-0"
                    aria-hidden="true"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex min-w-0 items-center gap-1">
                      <p className="min-w-0 truncate text-sm">{t(`skillNames.${key}`)}</p>
                      {skillHelpId(key) && (
                        <CharacterFieldHelp
                          field={skillHelpId(key)!}
                          label={t(`skillNames.${key}`)}
                        />
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground truncate">{t(`abilities.${ability}`)}</p>
                    <p className="text-xs text-muted-foreground">
                      ({abilityModifier >= 0 ? `+${abilityModifier}` : abilityModifier})
                    </p>
                  </div>
                  <div className="w-20 shrink-0">
                    <Input
                      {...field}
                      value={field.value === 0 ? "" : field.value}
                      className="text-center"
                      type="number"
                      placeholder={t("abilityBonusPlaceholder", {
                        value: abilityModifier >= 0 ? `+${abilityModifier}` : `${abilityModifier}`,
                      })}
                      aria-label={t(`skillNames.${key}`)}
                    />
                  </div>
                </div>
              </div>
            )}
          />
        );
      })}
    </div>
  );
}
