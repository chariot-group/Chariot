import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useTranslations } from "next-intl";

import { NEEDS } from "./introduction-needs";

/** Opens the docs page of a component. The preview frame targets the whole Storybook window, as wanted here. */
const docsHref = (page: string) => `./?path=/docs/ui-${page.toLowerCase().replace("/", "-")}--docs`;

const RULES = ["ruleReuse", "ruleStory", "ruleText", "ruleDesign"] as const;

function Introduction() {
  const t = useTranslations("storybook.intro");

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold">{t("title")}</h1>
        <p className="text-muted-foreground">{t("lead")}</p>
      </header>

      <section className="rounded-[15px] bg-card p-4">
        <h2 className="mb-2 font-semibold">{t("rulesTitle")}</h2>
        <ul className="flex list-disc flex-col gap-1 pl-5 text-sm">
          {RULES.map((rule) => (
            <li key={rule}>{t(rule)}</li>
          ))}
        </ul>
      </section>

      {(Object.keys(NEEDS) as (keyof typeof NEEDS)[]).map((group) => (
        <section key={group}>
          <h2 className="mb-2 text-lg font-semibold">{t(`groups.${group}`)}</h2>
          <dl className="divide-y divide-border">
            {NEEDS[group].map(([need, pages]) => (
              <div
                key={need}
                className="grid gap-1 py-2 text-sm sm:grid-cols-[16rem_1fr]">
                <dt>{t(`needs.${need}`)}</dt>
                <dd className="flex flex-wrap gap-x-3 gap-y-1">
                  {pages.map((page) => (
                    <a
                      key={page}
                      href={docsHref(page)}
                      className="text-primary-light underline underline-offset-4">
                      {page.split("/")[1]}
                    </a>
                  ))}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}

const meta = { title: "Introduction" } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Guide: Story = { render: () => <Introduction /> };
