import { Controller, UseFormReturn, FieldValues } from "react-hook-form";
import { MasteryIcon } from "@/components/character/StatIcons";
import { useTranslations } from "next-intl";
import { calculateSkillBonus } from "@/utils/global.utils";
import { SKILL_ICONS } from "@/components/character/skillIcons";
import { CharacterFieldHelp } from "@/components/character/fieldHelp/CharacterFieldHelp";
import { skillHelpId } from "@/lib/characterFieldHelp";

interface SkillsEditProps {
  form: UseFormReturn<FieldValues>;
  accentColor: string;
  enableHalfProficiency: boolean;
  enableExpertise: boolean;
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

/** Mastery levels already stored on the sheet that require the half-proficiency / expertise toggles. */
export function deriveMasteryToggles(masteries?: Record<string, unknown> | null): {
  halfProficiency: boolean;
  expertise: boolean;
} {
  const levels = Object.values(masteries ?? {});
  return { halfProficiency: levels.some((l) => l === 1), expertise: levels.some((l) => l === 3) };
}

export default function SkillsEdit({ form, accentColor, enableHalfProficiency, enableExpertise }: SkillsEditProps) {
  const t = useTranslations("characterDetail.player.general");

  /**
   * Détermine le prochain niveau de maîtrise selon les toggles actifs
   * @param currentLevel Niveau actuel (0, 1, 2, ou 3)
   * @returns Le prochain niveau
   */
  const getNextMasteryLevel = (currentLevel: number): number => {
    const hasHalf = enableHalfProficiency;
    const hasExpertise = enableExpertise;

    if (!hasHalf && !hasExpertise) {
      // Sans toggles : cycle 0 ↔ 2
      return currentLevel === 0 ? 2 : 0;
    } else if (hasHalf && !hasExpertise) {
      // Avec demi-maîtrise seulement : cycle 0 → 1 → 2 → 0
      if (currentLevel === 0) return 1;
      if (currentLevel === 1) return 2;
      return 0;
    } else if (!hasHalf && hasExpertise) {
      // Avec expertise seulement : cycle 0 → 2 → 3 → 0
      if (currentLevel === 0) return 2;
      if (currentLevel === 2) return 3;
      return 0;
    } else {
      // Avec les deux : cycle 0 → 1 → 2 → 3 → 0
      if (currentLevel === 0) return 1;
      if (currentLevel === 1) return 2;
      if (currentLevel === 2) return 3;
      return 0;
    }
  };

  /**
   * Toggle le niveau de maîtrise d'une compétence
   */
  const toggleSkillProficiency = (skillKey: string) => {
    const currentMasteryLevel = form.watch(`stats.masteries.${skillKey}`) || 0;
    const nextMasteryLevel = getNextMasteryLevel(currentMasteryLevel);

    // Mettre à jour le niveau de maîtrise dans le formulaire
    form.setValue(`stats.masteries.${skillKey}`, nextMasteryLevel, { shouldDirty: true });
  };

  return (
    <div className="grid flex-1 content-between grid-cols-1 @sm:grid-cols-2 @xl:grid-cols-3 gap-2">
      {skillsConfig.map(({ key, translationKey, abilityKey }) => {
        const SkillIcon = SKILL_ICONS[key];
        const masteryLevel = form.watch(`stats.masteries.${key}`) || 0;
        const proficiencyBonus = form.watch("stats.proficiencyBonus") || 2;
        const abilityScore = form.watch(`stats.abilityScores.${abilityKey}`) || 10;
        const skillBonus = calculateSkillBonus(masteryLevel, abilityScore, proficiencyBonus);
        const isActive = masteryLevel > 0;

        return (
          <Controller
            key={key}
            name={`stats.masteries.${key}`}
            control={form.control}
            render={() => (
              <div className="flex min-w-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => toggleSkillProficiency(key)}
                  className="min-w-0 flex-1 text-left">
                  <div className="p-2 hover:bg-gray-middle-light/50 transition-colors cursor-pointer">
                    <div className="text-sm flex items-center justify-between gap-2">
                      <div className="flex items-center min-w-0 flex-1 gap-2">
                        <span className="shrink-0">{SkillIcon ? <SkillIcon aria-hidden="true" /> : null}</span>
                        <span className={`truncate ${isActive && "italic"}`}>{t(`skillNames.${translationKey}`)}</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 justify-end">
                        <span className="font-bold shrink-0">
                          {skillBonus >= 0 ? `+${skillBonus}` : `${skillBonus}`}
                        </span>
                        <MasteryIcon
                          level={masteryLevel}
                          accentColor={accentColor}
                          size={20}
                        />
                      </div>
                    </div>
                  </div>
                </button>
                {skillHelpId(key) && (
                  <CharacterFieldHelp
                    field={skillHelpId(key)!}
                    label={t(`skillNames.${translationKey}`)}
                  />
                )}
              </div>
            )}
          />
        );
      })}
    </div>
  );
}
