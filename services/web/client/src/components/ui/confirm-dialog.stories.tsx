import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

function Demo({ neutral }: { neutral?: boolean }) {
  const t = useTranslations("storybook");
  return (
    <ConfirmDialog
      title={t(neutral ? "leaveTitle" : "endCombatTitle")}
      description={t(neutral ? "leaveText" : "endCombatText")}
      confirmLabel={t(neutral ? "leave" : "endCombat")}
      confirmVariant={neutral ? "primary" : "destructive"}
      onConfirm={() => undefined}>
      <Button variant={neutral ? "secondary" : "destructive"}>{t(neutral ? "leave" : "endCombat")}</Button>
    </ConfirmDialog>
  );
}

/**
 * Confirmation before an action that loses data (`destructive`, the default) or interrupts the user. The trigger is passed as child.
 */
const meta = { title: "UI/Overlays/ConfirmDialog", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Destructive: Story = { render: () => <Demo /> };
export const Neutral: Story = { render: () => <Demo neutral /> };
