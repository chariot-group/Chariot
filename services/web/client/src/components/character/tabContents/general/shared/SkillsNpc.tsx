import { useTranslations } from "next-intl";
import { SKILL_ICONS } from "@/components/character/skillIcons";
import { Stats } from "@/types/character";
import { CharacterFieldHelp } from "@/components/character/fieldHelp/CharacterFieldHelp";
import { skillHelpId } from "@/lib/characterFieldHelp";

interface NpcSkillsEditProps {
  stats: Stats;
}

export default function NpcSkillsEdit({ stats }: NpcSkillsEditProps) {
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
    <div className="grid flex-1 content-between grid-cols-1 @sm:grid-cols-2 @xl:grid-cols-3 gap-1">
      {skills.map(({ key, ability }) => {
        const Icon = SKILL_ICONS[key];
        const abilityScore = stats.abilityScores[ability] || 10;
        const skillValue = stats?.skills?.[key] ? stats?.skills?.[key] : Math.floor((abilityScore - 10) / 2);

        const skillFullName = t(`skillNames.${key}`);
        return (
          <div
            key={key}
            className="flex items-center gap-2 px-2 py-1.5 rounded-[10px]">
            {/* Icône compétence */}
            <Icon
              className="w-4 h-4 shrink-0 text-muted-foreground"
              aria-hidden="true"
            />

            {/* Nom + caractéristique */}
            <div className="min-w-0 flex-1">
              <div className="min-w-0">
                <div className="flex min-w-0 items-center gap-1">
                  <p className="min-w-0 text-sm leading-tight truncate">{skillFullName}</p>
                  {skillHelpId(key) && (
                    <CharacterFieldHelp
                      field={skillHelpId(key)!}
                      label={skillFullName}
                    />
                  )}
                </div>
              </div>
              <p className="text-xs text-muted-foreground leading-tight">{t(`abilities.${ability}`)}</p>
            </div>

            {/* Bonus */}
            <span className="text-sm font-bold tabular-nums shrink-0">
              {skillValue >= 0 ? `+${skillValue}` : `${skillValue}`}
            </span>
          </div>
        );
      })}
    </div>
  );
}
