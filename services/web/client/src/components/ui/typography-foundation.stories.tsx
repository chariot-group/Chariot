import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useTranslations } from "next-intl";

/** Text hierarchy of `docs/design.md` §4. */
const LEVELS = [
  ["pageTitle", "text-2xl sm:text-3xl font-bold"],
  ["sectionTitle", "text-base sm:text-lg md:text-xl font-bold"],
  ["body", "text-sm"],
  ["label", "text-sm font-medium"],
  ["meta", "text-xs text-white/70"],
  ["hint", "text-xs text-muted-foreground"],
] as const;

function Hierarchy() {
  const t = useTranslations("storybook.typography");
  return (
    <dl className="flex flex-col divide-y divide-border">
      {LEVELS.map(([level, classes]) => (
        <div
          key={level}
          className="grid gap-1 py-3 sm:grid-cols-[1fr_20rem] sm:items-baseline">
          <dt className={classes}>{t(level)}</dt>
          <dd>
            <code className="text-xs text-muted-foreground">{classes}</code>
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Radius language (§2.4): strongly rounded. Buttons own their radius, do not override it. */
const RADII = [
  ["rows", "rounded-[10px]"],
  ["controls", "rounded-[15px]"],
  ["cards", "rounded-[30px]"],
  ["pills", "rounded-full"],
] as const;

function Shapes() {
  const t = useTranslations("storybook.typography");
  return (
    <ul className="flex flex-wrap gap-3">
      {RADII.map(([use, radius]) => (
        <li
          key={use}
          className={`${radius} flex h-20 w-44 flex-col items-center justify-center bg-card`}>
          <span className="text-sm">{t(use)}</span>
          <code className="text-xs text-muted-foreground">{radius}</code>
        </li>
      ))}
    </ul>
  );
}

/**
 * Text hierarchy and shapes. The app declares Inter Tight but does not apply it yet (ticket #1709): text shows in
 * the system font.
 */
const meta = { title: "UI/Foundations/Typography", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const TextHierarchy: Story = { render: () => <Hierarchy /> };
export const Radius: Story = { render: () => <Shapes /> };
