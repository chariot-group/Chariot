import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import * as React from "react";
import { ChevronDown, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { ButtonGroup, ButtonGroupSeparator } from "@/components/ui/button-group";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

/** Compact size of the spell casting control, the only split button of the app. */
const COMPACT = "h-8 gap-1.5 px-3 text-sm has-[>svg]:px-2.5";

function CastSpell({ disabled }: { disabled?: boolean }) {
  const t = useTranslations("storybook");
  const [busy, setBusy] = React.useState(false);
  const cast = () => {
    setBusy(true);
    window.setTimeout(() => setBusy(false), 1500);
  };

  return (
    <ButtonGroup>
      <Button
        variant="secondary"
        className={cn(COMPACT, "rounded-l-[15px] rounded-r-none")}
        disabled={disabled || busy}
        aria-busy={busy}
        onClick={cast}>
        {busy && (
          <Loader2
            className="size-4 shrink-0 animate-spin"
            aria-hidden="true"
          />
        )}
        {t("castSpell")}
      </Button>
      <ButtonGroupSeparator />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="secondary"
            className={cn(COMPACT, "rounded-l-none rounded-r-[15px] border px-2.5")}
            disabled={disabled || busy}
            aria-label={t("moreOptions")}>
            <ChevronDown
              className="size-4"
              aria-hidden="true"
            />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="min-w-48">
          {[2, 3].map((level) => (
            <DropdownMenuItem
              key={level}
              onSelect={cast}>
              {t("castAtLevel", { level })}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </ButtonGroup>
  );
}

/**
 * Split button of spell casting: main action plus a menu of variants, separated by `ButtonGroupSeparator`.
 */
const meta = { title: "UI/Actions/ButtonGroup", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const SplitButton: Story = { render: () => <CastSpell /> };
export const Disabled: Story = { render: () => <CastSpell disabled /> };
