import { PlayerStats } from "@/types/character";
import { MasteryIcon } from "@/components/character/StatIcons";
import { calculateSkillBonus } from "@/utils/global.utils";
import { SKILL_ICONS } from "@/components/character/skillIcons";
import { useTranslations } from "next-intl";
import { CharacterFieldHelp } from "@/components/character/fieldHelp/CharacterFieldHelp";
import { skillHelpId } from "@/lib/characterFieldHelp";

interface SkillsProps {
  accentColor: string;
  stats: PlayerStats;
}

type AbilityKey = "strength" | "dexterity" | "constitution" | "intelligence" | "wisdom" | "charisma";

interface SkillConfig {
  key: string;
  translationKey: string;
  abilityKey: AbilityKey;
}

const skillsConfig: SkillConfig[] = [
  { key: "acrobatics", translationKey: "acrobatics", abilityKey: "dexterity" },
  { key: "arcana", translationKey: "arcana", abilityKey: "intelligence" },
  { key: "athletics", translationKey: "athletics", abilityKey: "strength" },
  { key: "stealth", translationKey: "stealth", abilityKey: "dexterity" },
  {
    key: "animalHandling",
    translationKey: "animalHandling",
    abilityKey: "wisdom",
  },
  {
    key: "sleightHand",
    translationKey: "sleightHand",
    abilityKey: "dexterity",
  },
  { key: "history", translationKey: "history", abilityKey: "intelligence" },
  {
    key: "intimidation",
    translationKey: "intimidation",
    abilityKey: "charisma",
  },
  { key: "insight", translationKey: "insight", abilityKey: "wisdom" },
  {
    key: "investigation",
    translationKey: "investigation",
    abilityKey: "intelligence",
  },
  { key: "medicine", translationKey: "medicine", abilityKey: "wisdom" },
  { key: "nature", translationKey: "nature", abilityKey: "intelligence" },
  { key: "perception", translationKey: "perception", abilityKey: "wisdom" },
  {
    key: "persuasion",
    translationKey: "persuasion",
    abilityKey: "charisma",
  },
  { key: "religion", translationKey: "religion", abilityKey: "intelligence" },
  { key: "performance", translationKey: "performance", abilityKey: "charisma" },
  { key: "survival", translationKey: "survival", abilityKey: "wisdom" },
  { key: "deception", translationKey: "deception", abilityKey: "charisma" },
];

export default function Skills({ accentColor, stats }: SkillsProps) {
  const t = useTranslations("characterDetail.player.general");

  return (
    <div className="grid flex-1 content-between grid-cols-1 @sm:grid-cols-2 @xl:grid-cols-3 gap-1">
      {skillsConfig.map(({ key, translationKey, abilityKey }) => {
        const SkillIcon = SKILL_ICONS[key];
        const masteryLevel = stats?.masteries[key as keyof typeof stats.masteries] || 0;
        const proficiencyBonus = stats?.proficiencyBonus || 2;
        const abilityScore = stats?.abilityScores[abilityKey] || 10;
        const skillBonus = calculateSkillBonus(masteryLevel, abilityScore, proficiencyBonus);
        const isActive = masteryLevel > 0;

        const skillFullName = t(`skillNames.${translationKey}`);
        return (
          <div
            key={key}
            className="flex items-center gap-2 px-2 py-1.5 rounded-[10px]">
            {/* Icône compétence */}
            <span className="shrink-0 text-muted-foreground">
              {SkillIcon ? <SkillIcon aria-hidden="true" /> : null}
            </span>

            {/* Nom + caractéristique */}
            <div className="min-w-0 flex-1">
              <div className="min-w-0">
                <span className="flex min-w-0 items-center gap-1">
                  <span className={`text-sm leading-tight truncate block${isActive ? " italic" : ""}`}>
                    {skillFullName}
                  </span>
                  {skillHelpId(key) && (
                    <CharacterFieldHelp
                      field={skillHelpId(key)!}
                      label={skillFullName}
                    />
                  )}
                </span>
              </div>
              <div className="text-xs text-muted-foreground leading-tight">{t(`abilities.${abilityKey}`)}</div>
            </div>

            {/* Bonus + maîtrise */}
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-sm font-bold tabular-nums">
                {skillBonus >= 0 ? `+${skillBonus}` : `${skillBonus}`}
              </span>
              <MasteryIcon
                level={masteryLevel}
                accentColor={accentColor}
                size={18}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
