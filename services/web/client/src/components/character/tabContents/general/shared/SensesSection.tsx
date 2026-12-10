import { Card } from "@/components/ui/card";
import { Sense } from "@/types/character";
import { useTranslations } from "next-intl";
import { useDistanceUnit } from "@/hooks/useDistanceUnit";
import { CharacterFieldHelp } from "@/components/character/fieldHelp/CharacterFieldHelp";

interface SensesSectionProps {
  senses?: Sense[];
  accentColor: string;
  embedded?: boolean;
}

export default function SensesSection({ senses = [], accentColor, embedded = false }: SensesSectionProps) {
  const t = useTranslations("characterDetail.player.general");
  const { displayFt, unitLabel, secondaryFt, secondaryUnitLabel } = useDistanceUnit();
  const hasRange = (value: Sense["value"]) => value !== null && value !== undefined && Number(value) > 0;
  const visibleSenses = senses.filter((sense) => sense.name || hasRange(sense.value));
  const formattedSenses = visibleSenses
    .map((sense) => {
      const name = sense.name || t("unnamedSense");
      if (!hasRange(sense.value)) return name;
      const ft = Number(sense.value);
      const primary = `${displayFt(ft)}${unitLabel}`;
      const secondary = secondaryFt ? ` (${secondaryFt(ft)}${secondaryUnitLabel})` : "";
      return `${name} (${primary}${secondary})`;
    })
    .join(", ");

  const content =
    visibleSenses.length > 0 ? (
      <span className="text-sm sm:text-base wrap-break-words">{formattedSenses}</span>
    ) : (
      <span className="text-sm sm:text-base text-muted-foreground">{t("noSenses")}</span>
    );

  return embedded ? (
    content
  ) : (
    <Card
      className="gap-3 py-4 px-4 md:px-6"
      role="region"
      aria-labelledby="senses-heading">
      <div className="flex min-w-0 items-center gap-1.5">
        <h2
          id="senses-heading"
          className={`text-xl sm:text-2xl font-semibold truncate ${accentColor}`}>
          {t("senses")}
        </h2>
        <CharacterFieldHelp
          field="senses"
          label={t("senses")}
        />
      </div>
      {content}
    </Card>
  );
}
