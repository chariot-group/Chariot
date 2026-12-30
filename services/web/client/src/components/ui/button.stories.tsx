import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import * as React from "react";
import { Loader2, Plus } from "lucide-react";
import { useTranslations } from "next-intl";

import { cn } from "@/lib/utils";
import { Button, toggleButtonPressedClassName } from "@/components/ui/button";

const VARIANTS = ["primary", "accent", "secondary", "destructive", "destructive-quiet", "overlay", "ghost", "link"] as const;
const TONES = ["violet", "blue", "red", "pink", "yellow", "green"] as const;
const SIZES = ["sm", "default", "lg"] as const;

/** Default story: translated label, props driven by the Controls panel. */
function TranslatedButton(args: React.ComponentProps<typeof Button>) {
  const t = useTranslations("common");
  return <Button {...args}>{t("save")}</Button>;
}

function IconButtons(args: React.ComponentProps<typeof Button>) {
  const t = useTranslations("storybook");
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button {...args}>
        <Plus />
        {t("add")}
      </Button>
      {/* Icon-only buttons are mostly `secondary` or `ghost`, always with an accessible name. */}
      {(["secondary", "ghost"] as const).map((variant) => (
        <Button
          key={variant}
          {...args}
          variant={variant}
          size="icon"
          aria-label={t("add")}>
          <Plus />
        </Button>
      ))}
    </div>
  );
}
function LoadingButton(args: React.ComponentProps<typeof Button>) {
  const t = useTranslations("common");
  const [loading, setLoading] = React.useState(false);
  return (
    <Button
      {...args}
      disabled={loading}
      aria-busy={loading}
      onClick={() => {
        setLoading(true);
        window.setTimeout(() => setLoading(false), 2000);
      }}>
      {loading && (
        <Loader2
          className="animate-spin"
          aria-hidden="true"
        />
      )}
      {t("save")}
    </Button>
  );
}
function SegmentedSelector() {
  const t = useTranslations("storybook");
  const [space, setSpace] = React.useState<"playerSpace" | "gmSpace">("playerSpace");
  return (
    <div
      className="flex gap-2"
      role="group"
      aria-label={t("spaces")}>
      {(["playerSpace", "gmSpace"] as const).map((key) => (
        <Button
          key={key}
          variant={space === key ? "primary" : "secondary"}
          aria-pressed={space === key}
          onClick={() => setSpace(key)}>
          {t(key)}
        </Button>
      ))}
    </div>
  );
}
function PressedToggle() {
  const t = useTranslations("storybook");
  const [pressed, setPressed] = React.useState(true);
  return (
    <Button
      variant="secondary"
      aria-pressed={pressed}
      className={cn(pressed && toggleButtonPressedClassName)}
      onClick={() => setPressed(!pressed)}>
      {t("filter")}
    </Button>
  );
}
function LongButton(args: React.ComponentProps<typeof Button>) {
  const t = useTranslations("storybook");
  return (
    <div className="w-48">
      <Button {...args}>{t("longLabel")}</Button>
    </div>
  );
}

/** Real labels from `messages/*.json`, so the Locale toolbar is visible on the story. */
function LocalizedButtons(args: React.ComponentProps<typeof Button>) {
  const t = useTranslations("common");
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button {...args}>{t("save")}</Button>
      <Button {...args} variant="secondary">
        {t("cancel")}
      </Button>
      <Button {...args} variant="destructive">
        {t("delete")}
      </Button>
      <div className="w-56">
        <Button {...args} variant="secondary">
          {t("lazyLoadError")}
        </Button>
      </div>
    </div>
  );
}

/**
 * Unified button system (FR-frontend-button-system, `docs/design.md` §5.1). Pick by role:
 * - `primary` (white): main action of a screen, sheet footer, sidebar create buttons, active segmented option;
 * - default (`accent`, violet): dialog validations, welcome and shop calls to action;
 * - `accent` + `tone`: color-coded context (sheet tab, sidebar session action, combat turn controls);
 * - `secondary`: cancel, export, back, inactive segmented option;
 * - `ghost`, `link`, `destructive`, icon sizes: utility cases.
 *
 * Set layout classes only (`w-full`, `flex-1`), never fill, text color, hover, height or radius.
 */
const meta = {
  title: "UI/Actions/Button",
  component: Button,
  parameters: { controls: { disable: false } },
  tags: ["autodocs"],
  argTypes: {
    variant: { control: "select", options: VARIANTS },
    tone: { control: "select", options: TONES, description: "Only applies to `variant=\"accent\"`" },
    size: { control: "select", options: [...SIZES, "icon", "icon-sm", "icon-lg", "multiline"] },
    shape: { control: "inline-radio", options: ["default", "pill"] },
    align: { control: "inline-radio", options: ["center", "start"] },
    disabled: { control: "boolean" },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { render: (args) => <TranslatedButton {...args} /> };

export const Variants: Story = {
  render: (args) => (
    <div className="flex flex-wrap items-center gap-3">
      {VARIANTS.map((variant) => (
        <Button key={variant} {...args} variant={variant}>
          {variant}
        </Button>
      ))}
    </div>
  ),
};

export const AccentTones: Story = {
  render: (args) => (
    <div className="flex flex-wrap items-center gap-3">
      {TONES.map((tone) => (
        <Button key={tone} {...args} variant="accent" tone={tone}>
          {tone}
        </Button>
      ))}
    </div>
  ),
};

export const Sizes: Story = {
  render: (args) => (
    <div className="flex flex-wrap items-center gap-3">
      {SIZES.map((size) => (
        <Button key={size} {...args} size={size}>
          {size}
        </Button>
      ))}
      {(["icon-sm", "icon", "icon-lg"] as const).map((size) => (
        <Button
          key={size}
          {...args}
          size={size}
          variant="secondary"
          aria-label={size}>
          <Plus />
        </Button>
      ))}
    </div>
  ),
};

export const WithIcon: Story = { render: (args) => <IconButtons {...args} /> };

export const Localized: Story = {
  render: (args) => <LocalizedButtons {...args} />,
};

export const Disabled: Story = {
  render: (args) => (
    <div className="flex flex-wrap items-center gap-3">
      {VARIANTS.map((variant) => (
        <Button key={variant} {...args} variant={variant} disabled>
          {variant}
        </Button>
      ))}
    </div>
  ),
};

export const Loading: Story = { render: (args) => <LoadingButton {...args} /> };

export const Segmented: Story = { render: () => <SegmentedSelector /> };

export const PressedFilter: Story = { render: () => <PressedToggle /> };

/** Fully rounded, next to pill controls only. */
export const Pill: Story = { args: { variant: "secondary", shape: "pill" }, render: (args) => <TranslatedButton {...args} /> };

export const LongLabel: Story = { render: (args) => <LongButton {...args} /> };

/** Several lines instead of an ellipsis, when the whole text matters (suggestion, welcome action). */
export const Wrapping: Story = {
  render: (args) => (
    <LongButton
      {...args}
      size="multiline"
    />
  ),
};
