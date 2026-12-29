import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useTranslations } from "next-intl";

import GeneralSectionCard from "@/components/character/tabContents/general/shared/GeneralSectionCard";
import GeneralTile from "@/components/character/tabContents/general/shared/GeneralTile";
import { Card } from "@/components/ui/card";

function Section() {
  const t = useTranslations("storybook");
  return (
    <GeneralSectionCard
      headingId="senses"
      title={t("senses")}
      accentColor="text-blue"
      className="max-w-sm">
      <p className="text-sm">{t("darkvision")}</p>
    </GeneralSectionCard>
  );
}

function Tiles() {
  const t = useTranslations("storybook");
  return (
    <div className="grid max-w-sm grid-cols-2 gap-3">
      <GeneralTile
        headingId="initiative"
        title={t("initiative")}
        accentColor="text-blue">
        <p className="text-2xl font-semibold">+3</p>
      </GeneralTile>
      <GeneralTile
        headingId="armor"
        title={t("armorClass")}
        accentColor="text-blue">
        <p className="text-2xl font-semibold">16</p>
      </GeneralTile>
    </div>
  );
}

function Facts() {
  const t = useTranslations("storybook");
  return (
    <div className="flex flex-wrap gap-2">
      {[
        [t("level"), "3"],
        [t("castingTime"), t("oneAction")],
      ].map(([label, value]) => (
        <Card
          key={label}
          className="flex flex-col gap-1 px-3 py-3 sm:flex-row sm:justify-between sm:gap-4 md:px-6 md:py-4">
          <span className="shrink-0 text-sm font-semibold text-pink md:text-base">{label}:</span>
          <span className="text-sm md:text-base">{value}</span>
        </Card>
      ))}
    </div>
  );
}

/**
 * Panel surface (`docs/design.md` §5.3). Screens do not compose `CardHeader` / `CardFooter` (only the error pages do): use a section card (`GeneralSectionCard`), a compact tile (`GeneralTile`) or a « label: value » fact card (spell sheet).
 */
const meta = { title: "UI/Display/Card", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const SectionCard: Story = { render: () => <Section /> };
export const CompactTiles: Story = { render: () => <Tiles /> };
export const FactCards: Story = { render: () => <Facts /> };
