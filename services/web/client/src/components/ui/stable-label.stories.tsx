import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import * as React from "react";
import { Check, Link, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button, copySuccessButtonClassName } from "@/components/ui/button";
import { StableLabel } from "@/components/ui/stable-label";
import { cn } from "@/lib/utils";

type CopyState = "idle" | "loading" | "success";

function CopyButton({ initial = "idle" }: { initial?: CopyState }) {
  const t = useTranslations("storybook");
  const [state, setState] = React.useState<CopyState>(initial);
  const copy = () => {
    setState("loading");
    window.setTimeout(() => setState("success"), 600);
    window.setTimeout(() => setState("idle"), 2600);
  };

  return (
    <Button
      variant="secondary"
      size="sm"
      className={cn("whitespace-nowrap transition-colors", state === "success" && copySuccessButtonClassName)}
      disabled={state !== "idle"}
      onClick={copy}>
      {state === "loading" && <Loader2 className="animate-spin" />}
      {state === "success" && <Check />}
      {state === "idle" && <Link />}
      <StableLabel
        label={t(state === "success" ? "linkCopied" : "copyLink")}
        alternates={[t("copyLink"), t("linkCopied")]}
      />
    </Button>
  );
}

/**
 * Label slot keeping the button width when its text switches. Copy button pattern (referral link, session code):
 * idle → loading → confirmed with `copySuccessButtonClassName`, disabled meanwhile (FR-frontend-button-system).
 */
const meta = { title: "UI/Actions/StableLabel", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Idle: Story = { render: () => <CopyButton /> };
export const Copied: Story = { render: () => <CopyButton initial="success" /> };
