import { Card } from "@/components/ui/card";
import StatsSummary from "@/components/character/tabContents/shared/StatsSummary";
import { NPC, Player } from "@/types/character";
import { useTranslations } from "next-intl";
import CharacterHealthBar from "@/components/character/CharacterHealthBar";
import { LongRestButton } from "@/components/character/LongRestButton";
import { useAppSelector } from "@/store/hooks";
import { selectIsSessionLaunched } from "@/store/slices/sessionSlice";
import { selectContextMode } from "@/store/slices/environmentSlice";
import { selectUser } from "@/store/slices/userSlice";
import { canUseLongRest } from "@/utils/rest.utils";
import { CharacterFieldHelp } from "@/components/character/fieldHelp/CharacterFieldHelp";

interface NpcStatisticsProps {
  npc: NPC;
  accentColor: string;
  /** Layout classes; replaces the default `h-fit`. */
  className?: string;
  /** General tab: passive perception as a 4th key stat (FR-character-statistics-card). */
  showPassivePerception?: boolean;
  /** Enables the GM long rest control (FR-character-long-rest). */
  onCharacterUpdate?: (updated?: Player | NPC) => void;
}

export default function NpcStatistics({
  npc,
  accentColor,
  className,
  showPassivePerception,
  onCharacterUpdate,
}: NpcStatisticsProps) {
  const t = useTranslations("characterDetail.battle");
  // Help title without the trailing « : » of the message.
  const hitPointsRollLabel = t("hitPointsRoll").replace(/\s*:\s*$/, "");
  const isSessionLaunched = useAppSelector(selectIsSessionLaunched);
  const isPlayerSpace = useAppSelector(selectContextMode) === "player";
  const currentUserId = useAppSelector(selectUser)?.keycloakId ?? null;
  /** @see FR-character-long-rest */
  const canLongRest =
    Boolean(onCharacterUpdate) &&
    canUseLongRest({
      isPlayerCharacter: false,
      isSessionLaunched,
      isPlayerSpace,
      isOwnCharacter: currentUserId != null && npc.createdBy === currentUserId,
    });

  return (
    <Card
      className={`gap-3 p-4 md:px-6 ${className ?? "h-fit"}`}
      role="region"
      aria-labelledby="stats-heading-npc">
      <h2
        id="stats-heading-npc"
        className={`text-xl sm:text-2xl font-semibold ${accentColor}`}>
        {t("stats")}
      </h2>
      <StatsSummary
        armorClass={npc.stats.armorClass}
        initiative={npc.stats.initiative}
        size={npc.stats.size}
        speed={npc.stats.speed}
        passivePerception={showPassivePerception ? npc.stats.passivePerception : undefined}
      />
      <div className="flex min-w-0 items-center gap-1">
        <div className="min-w-0 flex-1">
          <CharacterHealthBar
            currentHP={npc.stats.currentHitPoints}
            maxHP={npc.stats.maxHitPoints}
            tempHP={npc.stats.tempHitPoints}
          />
        </div>
        <CharacterFieldHelp
          field="hitPoints"
          label={t("healthPoints")}
        />
      </div>
      <div className="text-lg">
        <span>
          <CharacterFieldHelp
            field="npcHitPointsRoll"
            className="text-base"
            label={hitPointsRollLabel}
          />{" "}
          {t("hitPointsRoll")}
        </span>
        {npc.hitPointsRoll && <span className="font-bold"> {npc.hitPointsRoll}</span>}
      </div>
      {canLongRest && onCharacterUpdate && (
        <div className="mt-1 flex w-full min-w-0 justify-end border-t border-border px-2 pt-3">
          <LongRestButton
            character={npc}
            onApplied={(updated) => onCharacterUpdate(updated)}
            showLabel
          />
        </div>
      )}
    </Card>
  );
}
