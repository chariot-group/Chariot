import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useTranslations } from "next-intl";

import { SidebarLoadMoreButton } from "@/components/layout/Sidebar/SidebarLoadMoreButton";

function LoadMore({ loading, withAvatar }: { loading?: boolean; withAvatar?: boolean }) {
  const t = useTranslations("storybook");
  return (
    <div className="w-72">
      <SidebarLoadMoreButton
        loading={Boolean(loading)}
        onLoadMore={() => undefined}
        label={t("loadMore")}
        ariaLabel={t("loadMore")}
        withAvatar={withAvatar}
        className="w-full cursor-pointer py-2 text-sm"
      />
    </div>
  );
}

/**
 * Loading placeholders. Never a spinner for a list: rows shaped like the items (FR-sidebar-navigation). The story renders the real sidebar « Load more » button.
 */
const meta = { title: "UI/Display/Skeleton", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Idle: Story = { render: () => <LoadMore /> };
export const Loading: Story = { render: () => <LoadMore loading /> };
export const LoadingWithAvatar: Story = { render: () => (
    <LoadMore
      loading
      withAvatar
    />
  ) };
