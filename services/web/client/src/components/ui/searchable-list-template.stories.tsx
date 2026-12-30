import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import * as React from "react";
import { useTranslations } from "next-intl";

import { CompanionsSearchField } from "@/components/character/tabContents/companions/view/CompanionsSearchField";

const NAMES = ["goblin", "ogre", "dragon"] as const;

function SearchableList({ initial = "" }: { initial?: string }) {
  const t = useTranslations("storybook");
  const [query, setQuery] = React.useState(initial);
  const shown = NAMES.filter((name) => t(name).toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <div className="flex max-w-sm flex-col gap-3">
      <CompanionsSearchField
        value={query}
        onChange={setQuery}
        resultCount={shown.length}
      />
      {shown.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("noResult")}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {shown.map((name) => (
            <li
              key={name}
              className="rounded-[13px] bg-card px-3 py-2 text-sm">
              {t(name)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * Filterable list: the search field above, the rows below, and a sentence when nothing matches.
 */
const meta = { title: "UI/Templates/SearchableList", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Results: Story = { render: () => <SearchableList /> };
export const NoMatch: Story = { render: () => <SearchableList initial="zzz" /> };
