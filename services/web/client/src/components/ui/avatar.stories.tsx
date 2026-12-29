import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useTranslations } from "next-intl";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";

function Initials() {
  const t = useTranslations("storybook");
  return (
    <Avatar
      role="img"
      aria-label={t("initials")}
      className="h-10 w-10 sm:h-12 sm:w-12">
      <AvatarFallback className="bg-gray-middle-light">EP</AvatarFallback>
    </Avatar>
  );
}

/**
 * Profile avatar of the header: initials on a neutral fill.
 */
const meta = { title: "UI/Display/Avatar", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const ProfileInitials: Story = { render: () => <Initials /> };
