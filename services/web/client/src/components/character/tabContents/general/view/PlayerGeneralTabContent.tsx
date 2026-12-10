import CharacterIdentityCard from "@/components/character/tabContents/general/shared/CharacterIdentityCard";
import GeneralSectionCard from "@/components/character/tabContents/general/shared/GeneralSectionCard";
import GeneralTile from "@/components/character/tabContents/general/shared/GeneralTile";
import SavingThrow from "@/components/character/tabContents/general/shared/SavingThrow";
import Skills from "@/components/character/tabContents/general/shared/Skills";
import {
  GENERAL_ABILITIES_LIST_MAX_HEIGHT_CLASS,
  GENERAL_BENTO_CONTAINER_CLASS,
  GENERAL_BENTO_GRID_CLASS,
  PLAYER_GRID_ROWS_CLASS,
  PLAYER_VIEW_SLOTS as SLOTS,
} from "@/components/character/tabContents/general/shared/generalBentoLayout";
import { NPC, Player } from "@/types/character";
import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import AbilityScores from "@/components/character/tabContents/general/shared/AbilityScores";
import { InfoTooltip } from "@/components/ui/info-tooltip";
import AbilitiesSection from "@/components/character/tabContents/shared/AbilitiesSection";
import Statistics from "@/components/character/tabContents/shared/Statistics";
import { Button } from "@/components/ui/button";
import { useAppSelector } from "@/store/hooks";
import { selectIsSessionLaunched } from "@/store/slices/sessionSlice";
import CharacterService from "@/services/CharacterService";
import { toast } from "react-toastify";
import SensesSection from "@/components/character/tabContents/general/shared/SensesSection";
import ProficiencyValue from "@/components/character/tabContents/general/shared/ProficiencyValue";
import { CharacterFieldHelp } from "@/components/character/fieldHelp/CharacterFieldHelp";

interface PlayerGeneralTabContentProps {
  player: Player;
  accentColor: string;
  /** @see FR-character-detail-view */
  avatar?: ReactNode;
  onCharacterUpdate?: (updated?: Player | NPC) => void;
}

export default function PlayerGeneralTabContent({
  player,
  accentColor,
  avatar,
  onCharacterUpdate,
}: PlayerGeneralTabContentProps) {
  const t = useTranslations("characterDetail.player.general");
  const tPlayer = useTranslations("characterDetail.player");
  const tAlignment = useTranslations("alignments");
  const tClass = useTranslations("classes");
  const isSessionLaunched = useAppSelector(selectIsSessionLaunched);
  const [isInspirationLoading, setIsInspirationLoading] = useState(false);

  function infoExhaustionLevel(level: number): string {
    return t(`exhaustionLevels.${level}`);
  }

  const proficiencyBonus = player?.stats?.proficiencyBonus ?? 0;

  /** @see FR-character-general-bento-layout */
  return (
    <div className={`${GENERAL_BENTO_CONTAINER_CLASS} px-2 sm:px-0`}>
      <div
        className={`${GENERAL_BENTO_GRID_CLASS} ${PLAYER_GRID_ROWS_CLASS}`}
        role="main"
        aria-label={t("characterInfoLabel")}>
        {/* Personnage */}
        <CharacterIdentityCard
          accentColor={accentColor}
          className={SLOTS.character}
          avatar={avatar}
          firstname={player?.firstname}
          lastname={player?.lastname}
          surname={player?.surname}
          facts={[
            {
              key: "race",
              help: "race",
              label: t("raceLabel"),
              value: player?.profile?.race,
              secondary: player?.profile?.subrace,
            },
            {
              key: "level",
              help: "level",
              label: t("levelLabel"),
              value: player?.progression?.level ?? 0,
              secondary: `${player?.progression?.experience ?? 0} XP`,
            },
            {
              key: "alignment",
              help: "alignment",
              label: tPlayer("alignment"),
              value: player?.profile?.alignment ? tAlignment(player.profile.alignment) : undefined,
            },
            { key: "background", label: t("background"), value: player?.profile?.history, help: "background" },
          ]}
          classes={(player?.class ?? []).map((c) => ({ name: tClass(c.name), level: c.level, subclass: c.subclass }))}
        />

        <Statistics
          player={player}
          accentColor={accentColor}
          onCharacterUpdate={onCharacterUpdate}
          className={`${SLOTS.statistics} justify-between`}
        />

        <GeneralTile
          headingId="passive-perception-heading"
          title={t("passivePerception")}
          titleHelp={
            <CharacterFieldHelp
              field="passivePerception"
              label={t("passivePerception")}
            />
          }
          accentColor={accentColor}
          className={SLOTS.tile}>
          <p
            className="text-xl sm:text-2xl font-bold tabular-nums"
            aria-label={`${t("passivePerception")} : ${player?.stats?.passivePerception}`}>
            {player?.stats?.passivePerception}
          </p>
        </GeneralTile>

        <GeneralTile
          headingId="inspiration-heading"
          title={t("inspiration")}
          titleHelp={
            <CharacterFieldHelp
              field="inspiration"
              label={t("inspiration")}
            />
          }
          accentColor={accentColor}
          className={SLOTS.tile}>
          {isSessionLaunched ? (
            player.inspiration ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="h-auto min-h-8 w-full whitespace-normal"
                disabled={isInspirationLoading}
                aria-label={t("inspirationUseButtonLabel")}
                onClick={async () => {
                  if (!onCharacterUpdate) return;
                  setIsInspirationLoading(true);
                  try {
                    const updated = (await CharacterService.updateCharacter("players", player._id, {
                      inspiration: false,
                    })) as Player;
                    onCharacterUpdate(updated);
                  } catch {
                    toast.error(t("inspirationUseError"), { toastId: "inspiration-error" });
                  } finally {
                    setIsInspirationLoading(false);
                  }
                }}>
                {t("inspirationUseButton")}
              </Button>
            ) : (
              <span className="text-base sm:text-lg font-semibold text-muted-foreground">
                {t("inspirationInactive")}
              </span>
            )
          ) : (
            <p
              className="text-base sm:text-lg font-semibold"
              aria-label={`${t("inspiration")} : ${player.inspiration ? t("inspirationActive") : t("inspirationInactive")}`}>
              {player.inspiration ? t("inspirationActive") : t("inspirationInactive")}
            </p>
          )}
        </GeneralTile>

        <GeneralTile
          headingId="exhaustion-heading"
          title={t("exhaustion")}
          titleHelp={
            <CharacterFieldHelp
              field="exhaustion"
              label={t("exhaustion")}
            />
          }
          accentColor={accentColor}
          className={SLOTS.tile}>
          <InfoTooltip
            content={infoExhaustionLevel(player.exhaustionLevel)}
            side="top"
            moreInfoLabel={infoExhaustionLevel(player.exhaustionLevel)}>
            <span
              className="text-xl sm:text-2xl font-bold tabular-nums cursor-help focus:outline-none focus:ring-1 focus:ring-offset-2 rounded"
              aria-label={`${t("exhaustionLevel")} ${player.exhaustionLevel}`}>
              {player.exhaustionLevel}
            </span>
          </InfoTooltip>
        </GeneralTile>

        <GeneralTile
          headingId="proficiency-bonus-heading"
          title={t("proficiencyBonus")}
          titleHelp={
            <CharacterFieldHelp
              field="proficiencyBonus"
              label={t("proficiencyBonus")}
            />
          }
          accentColor={accentColor}
          className={SLOTS.tile}>
          <p
            className="text-xl sm:text-2xl font-bold tabular-nums"
            aria-label={`${t("proficiencyBonus")} ${proficiencyBonus}`}>
            {proficiencyBonus >= 0 ? `+${proficiencyBonus}` : `${proficiencyBonus}`}
          </p>
        </GeneralTile>

        <GeneralSectionCard
          headingId="skills-heading"
          title={t("skills")}
          titleHelp={
            <CharacterFieldHelp
              field="skills"
              label={t("skills")}
            />
          }
          accentColor={accentColor}
          className={SLOTS.skills}>
          <Skills
            accentColor={accentColor}
            stats={player?.stats}
          />
        </GeneralSectionCard>

        <AbilityScores
          character={player}
          accentColor={accentColor}
          className={SLOTS.abilityScores}
        />

        <GeneralSectionCard
          headingId="saving-throws-heading"
          title={t("savingThrows")}
          titleHelp={
            <CharacterFieldHelp
              field="savingThrows"
              label={t("savingThrows")}
            />
          }
          accentColor={accentColor}
          className={SLOTS.savingThrows}>
          <div
            className="grid flex-1 content-evenly grid-cols-3 gap-x-2 gap-y-1"
            role="list">
            {player?.stats &&
              Object.keys(player.stats.savingThrows).map((key) => (
                <SavingThrow
                  key={key}
                  skillName={key as keyof typeof player.stats.abilityScores}
                  accentColor={accentColor}
                  stats={player.stats}
                />
              ))}
          </div>
        </GeneralSectionCard>

        <AbilitiesSection
          abilities={player.abilities}
          accentColor={accentColor}
          title={t("characterAbilities")}
          titleHelp={
            <CharacterFieldHelp
              field="abilitiesAndTraits"
              label={t("characterAbilities")}
            />
          }
          headingId="abilities-heading"
          boundedList
          boundedClassName={GENERAL_ABILITIES_LIST_MAX_HEIGHT_CLASS}
          className={`gap-3 ${SLOTS.abilities}`}
          characterId={player._id}
          characterKind="players"
          onAfterAbilityUse={onCharacterUpdate as () => void}
        />

        <GeneralSectionCard
          headingId="proficiencies-heading"
          title={t("proficiencies")}
          accentColor={accentColor}
          className={SLOTS.proficiencies}>
          <dl className="grid flex-1 content-start gap-x-6 gap-y-3 @lg:grid-cols-2 @4xl:grid-cols-3">
            <div className="flex flex-col">
              <dt className="text-sm sm:text-base font-semibold">
                {t("languages")}{" "}
                <CharacterFieldHelp
                  field="languages"
                  label={t("languages")}
                />{" "}
                :
              </dt>
              <dd>
                <ProficiencyValue
                  items={player?.stats?.languages}
                  emptyLabel={t("noLanguages")}
                />
              </dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-sm sm:text-base font-semibold">
                {t("senses")}{" "}
                <CharacterFieldHelp
                  field="senses"
                  label={t("senses")}
                />{" "}
                :
              </dt>
              <dd>
                <SensesSection
                  senses={player?.stats?.senses}
                  accentColor={accentColor}
                  embedded
                />
              </dd>
            </div>
            <div className="flex flex-col">
              <dt className="text-sm sm:text-base font-semibold">
                {t("tools")}{" "}
                <CharacterFieldHelp
                  field="tools"
                  label={t("tools")}
                />{" "}
                :
              </dt>
              <dd>
                <ProficiencyValue
                  items={player?.stats?.tools}
                  emptyLabel={t("noTools")}
                />
              </dd>
            </div>
            <div className="flex flex-col">
              <dt className="text-sm sm:text-base font-semibold">
                {t("weapons")}{" "}
                <CharacterFieldHelp
                  field="weapons"
                  label={t("weapons")}
                />{" "}
                :
              </dt>
              <dd>
                <ProficiencyValue
                  items={player?.stats?.weapons}
                  emptyLabel={t("noWeapons")}
                />
              </dd>
            </div>
            <div className="flex flex-col">
              <dt className="text-sm sm:text-base font-semibold">
                {t("armors")}{" "}
                <CharacterFieldHelp
                  field="armors"
                  label={t("armors")}
                />{" "}
                :
              </dt>
              <dd>
                <ProficiencyValue
                  items={player?.stats?.armors}
                  emptyLabel={t("noArmors")}
                />
              </dd>
            </div>
          </dl>
        </GeneralSectionCard>
      </div>
    </div>
  );
}
