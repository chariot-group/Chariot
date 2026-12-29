import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import * as React from "react";
import { ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";

function Section({ initial = false }: { initial?: boolean }) {
  const t = useTranslations("storybook");
  const [open, setOpen] = React.useState(initial);
  return (
    <Collapsible
      open={open}
      onOpenChange={setOpen}
      className="flex w-72 flex-col gap-2">
      <CollapsibleTrigger
        className={cn(
          "flex w-full shrink-0 cursor-pointer items-center gap-2 rounded-[12px] px-3 py-1.5 text-sm text-white/80 transition-all duration-150 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/50",
          open && "font-bold text-white",
        )}>
        <ChevronRight
          aria-hidden="true"
          className={cn("h-4 w-4 shrink-0 transition-all duration-100", open && "rotate-90")}
        />
        <span className="min-w-0 flex-1 truncate text-left">{t("groupWithout")}</span>
      </CollapsibleTrigger>
      <CollapsibleContent className="px-3 text-sm">
        <p className="py-1.5">{t("characterNameValue")}</p>
      </CollapsibleContent>
    </Collapsible>
  );
}

/** Show / hide block of the sidebar sections: chevron on the left, rotating when open. */
const meta = { title: "UI/Display/Collapsible", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = { render: () => <Section /> };
export const Open: Story = { render: () => <Section initial /> };
