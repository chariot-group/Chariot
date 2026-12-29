import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import * as React from "react";
import { useTranslations } from "next-intl";

import { SKELETON_BAR_CLASS, SkeletonBar } from "@/components/character/skeleton/CharacterSheetSkeleton";
import { SidebarLoadMoreButton } from "@/components/layout/Sidebar/SidebarLoadMoreButton";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

function LoadMore({ initial, withAvatar }: { initial?: boolean; withAvatar?: boolean }) {
  const t = useTranslations("storybook");
  const [loading, setLoading] = React.useState(Boolean(initial));
  return (
    <div className="w-72">
      <SidebarLoadMoreButton
        loading={loading}
        onLoadMore={() => {
          setLoading(true);
          window.setTimeout(() => setLoading(false), 1500);
        }}
        label={t("loadMore")}
        ariaLabel={t("loadMore")}
        withAvatar={withAvatar}
        className="w-full cursor-pointer py-2 text-sm"
      />
    </div>
  );
}

/** Placeholder rows shaped like the future items: `Skeleton` with `SKELETON_BAR_CLASS`. */
function Rows() {
  const t = useTranslations("storybook");
  return (
    <div
      role="status"
      aria-label={t("loading")}
      className="flex w-72 flex-col gap-3">
      {["w-3/4", "w-1/2", "w-2/3"].map((width) => (
        <div
          key={width}
          className="flex items-center gap-2">
          <Skeleton className={cn(SKELETON_BAR_CLASS, "size-8 shrink-0 rounded-full")} />
          <SkeletonBar className={cn("h-4", width)} />
        </div>
      ))}
    </div>
  );
}

/**
 * Loading placeholders: a list or a page loads as rows shaped like its content (FR-sidebar-navigation), with
 * `bg-gray` and no pulse when motion is reduced. Spinners are for a button or an action in progress.
 */
const meta = { title: "UI/Display/Skeleton", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const ListRows: Story = { render: () => <Rows /> };
export const Idle: Story = { render: () => <LoadMore /> };
export const Loading: Story = { render: () => <LoadMore initial /> };
export const LoadingWithAvatar: Story = {
  render: () => (
    <LoadMore
      initial
      withAvatar
    />
  ),
};
