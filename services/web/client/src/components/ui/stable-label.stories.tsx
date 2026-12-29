import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useTranslations } from "next-intl";

import { Check, Link } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StableLabel } from "@/components/ui/stable-label";

function CopyButton({ copied }: { copied?: boolean }) {
  const t = useTranslations("storybook");
  return (
    <Button variant="secondary">
      {copied ? <Check /> : <Link />}
      <StableLabel
        label={t(copied ? "linkCopied" : "copyLink")}
        alternates={[t("copyLink"), t("linkCopied")]}
      />
    </Button>
  );
}

/**
 * Label slot keeping the button width when its text switches (copy confirmation, FR-frontend-button-system).
 */
const meta = { title: "UI/Actions/StableLabel", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Idle: Story = { render: () => <CopyButton /> };
export const Copied: Story = { render: () => <CopyButton copied /> };
