import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useTranslations } from "next-intl";

import { MediaAvatar } from "@/components/media/MediaAvatar";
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

/** Character or campaign picture without image: `MediaAvatar` shows its placeholder. */
function Media() {
  const t = useTranslations("storybook");
  return (
    <div className="flex items-center gap-3">
      {(["xs", "thumb"] as const).map((size) => (
        <MediaAvatar
          key={size}
          scope="character"
          entityId="storybook"
          size={size}
          enabled={false}
          alt={t("characterNameValue")}
        />
      ))}
    </div>
  );
}

/**
 * `Avatar` is the profile avatar of the header (initials on a neutral fill). Characters and campaigns use
 * `MediaAvatar` (rounded picture or placeholder, FR-media-avatars).
 */
const meta = { title: "UI/Display/Avatar", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const ProfileInitials: Story = { render: () => <Initials /> };
export const CharacterWithoutPicture: Story = { render: () => <Media /> };
