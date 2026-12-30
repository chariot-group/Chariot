import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useTranslations } from "next-intl";

/** Literal classes, so Tailwind generates them. Values live in `globals.css` only. */
const GROUPS = {
  surfaces: ["bg-background", "bg-card", "bg-gray-middle-light", "bg-gray"],
  texts: ["bg-foreground", "bg-white", "bg-muted-foreground", "bg-primary-light"],
  actions: ["bg-primary", "bg-destructive"],
  domains: ["bg-blue", "bg-red", "bg-pink", "bg-yellow", "bg-green"],
  lines: ["bg-border", "bg-frame", "bg-input", "bg-layout-divider"],
} as const;

function Swatches() {
  const t = useTranslations("storybook.colors");
  return (
    <div className="flex flex-col gap-6">
      {(Object.keys(GROUPS) as (keyof typeof GROUPS)[]).map((group) => (
        <section key={group}>
          <h2 className="font-semibold">{t(`${group}.title`)}</h2>
          <p className="mb-2 text-sm text-muted-foreground">{t(`${group}.use`)}</p>
          <ul className="flex flex-wrap gap-3">
            {GROUPS[group].map((token) => (
              <li
                key={token}
                className="flex w-40 flex-col gap-1">
                <span className={`${token} h-14 rounded-[15px] border border-border`} />
                <code className="text-xs">{token.slice(3)}</code>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

/**
 * Color tokens by role (`docs/design.md` §2), shown in the current theme. Use the token name with `bg-`, `text-`
 * or `border-`; never a hex value. `primary` is a fill: violet text and icons use `primary-light`.
 */
const meta = { title: "UI/Foundations/Colors", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Tokens: Story = { render: () => <Swatches /> };
