import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useTranslations } from "next-intl";

import { DeleteIconButton } from "@/components/ui/delete-icon-button";

function Demo({ disabled }: { disabled?: boolean }) {
  const t = useTranslations("storybook");
  return (
    <DeleteIconButton
      aria-label={t("deleteAction")}
      disabled={disabled}
    />
  );
}

/**
 * The only trash button for removing a row or block in edit forms. `aria-label` is required.
 */
const meta = { title: "UI/Display/DeleteIconButton", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = { render: () => <Demo /> };
export const Disabled: Story = { render: () => <Demo disabled /> };
