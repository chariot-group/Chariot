import { MasteryIcon } from "@/components/character/StatIcons";

import { useTranslations } from "next-intl";
import { Stats } from "@/types/character";
import { AbilityScores } from "@/types/character";

interface SavingThrowProps {
  skillName: keyof AbilityScores;
  accentColor: string;
  tooltip?: string | undefined;
  stats: Stats;
}

export default function SavingThrow({ skillName, accentColor, stats }: SavingThrowProps) {
  const t = useTranslations("characterDetail.player.general");

  const abilityScore = stats?.abilityScores?.[skillName] ?? 10;
  const savingThrowValue = stats?.savingThrows?.[skillName] ?? 0;
  const abilityModifier = Math.floor((abilityScore - 10) / 2);
  const isProficient = savingThrowValue !== 0;
  const displayBonus = isProficient ? abilityModifier + savingThrowValue : abilityModifier;
  const masteryLevel = isProficient ? 2 : 0;

  const abbr = t(`abilitiesAbbr.${skillName}`);
  const fullName = t(`abilities.${skillName}`);
  const bonusStr = displayBonus >= 0 ? `+${displayBonus}` : `${displayBonus}`;

  return (
    <div
      className="flex flex-col items-center gap-0 py-1.5 px-1 rounded-[10px]"
      role="listitem"
      aria-label={`${fullName} : ${bonusStr}`}>
      <span className="flex items-center gap-1 mb-1">
        <span className="text-xs sm:text-sm font-semibold uppercase tracking-wide text-gray-light leading-none">
          {abbr}
        </span>
        <MasteryIcon
          level={masteryLevel}
          accentColor={accentColor}
          size={14}
        />
      </span>
      <span className={`text-base sm:text-lg font-bold leading-none text-foreground${isProficient ? " italic" : ""}`}>
        {bonusStr}
      </span>
    </div>
  );
}
