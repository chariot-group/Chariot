import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useTranslations } from "next-intl";

import ToastContainer from "@/components/ToastContainer";
import { Button } from "@/components/ui/button";
import { showToast } from "@/lib/toast";

const TYPES = ["success", "error", "info", "warning"] as const;

function Notifications() {
  const t = useTranslations("storybook");
  return (
    <div className="flex flex-wrap gap-3">
      {TYPES.map((type) => (
        <Button
          key={type}
          variant="secondary"
          onClick={() => showToast(t(`toast.${type}`), type)}>
          {t(`toast.${type}`)}
        </Button>
      ))}
      <ToastContainer />
    </div>
  );
}

/**
 * Result of an action: `showToast(message, type)`. The container is mounted once by the app shell
 * (bottom right, 2 s). Field errors stay under their field, not in a toast.
 */
const meta = {
  title: "UI/Templates/Toast",
  tags: ["autodocs"],
  parameters: { docs: { story: { inline: false, height: "360px" } } },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Types: Story = { render: () => <Notifications /> };
