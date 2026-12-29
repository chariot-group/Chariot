import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";

const VARIANTS = ["primary", "accent", "secondary", "destructive", "ghost", "link"] as const;
const TONES = ["violet", "blue", "red", "pink", "yellow", "green"] as const;
const SIZES = ["sm", "default", "lg"] as const;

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
 * Unified button system (FR-frontend-button-system, `docs/design.md` §5.1).
 * Use `accent` (violet) for the main action of a view, `primary` for a neutral strong action,
 * `secondary` for secondary actions, `destructive` for irreversible ones.
 */
const meta = {
  title: "UI/Button",
  component: Button,
  tags: ["autodocs"],
  args: { children: "Button" },
  argTypes: {
    variant: { control: "select", options: VARIANTS },
    tone: { control: "select", options: TONES, description: "Only applies to `variant=\"accent\"`" },
    size: { control: "select", options: [...SIZES, "icon", "icon-sm", "icon-lg"] },
    align: { control: "inline-radio", options: ["center", "start"] },
    disabled: { control: "boolean" },
  },
} satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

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
      <Button {...args} size="icon" aria-label="Add">
        <Plus />
      </Button>
    </div>
  ),
};

export const WithIcon: Story = {
  render: (args) => (
    <Button {...args}>
      <Plus />
      Add
    </Button>
  ),
};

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

export const LongLabel: Story = {
  args: { children: "A very long button label that must not overflow its container" },
  render: (args) => (
    <div className="w-48">
      <Button {...args} />
    </div>
  ),
};
