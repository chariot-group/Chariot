import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import * as React from "react";
import { useTranslations } from "next-intl";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";

function Demo({ neutral }: { neutral?: boolean }) {
  const t = useTranslations("storybook");
  return (
    <ConfirmDialog
      title={t(neutral ? "startCombatTitle" : "endCombatTitle")}
      description={t(neutral ? "startCombatText" : "endCombatText")}
      confirmLabel={t(neutral ? "startCombat" : "endCombat")}
      cancelLabel={t("cancel")}
      confirmVariant={neutral ? "primary" : "destructive"}
      onConfirm={() => undefined}>
      <Button variant={neutral ? "primary" : "destructive"}>{t(neutral ? "startCombat" : "endCombat")}</Button>
    </ConfirmDialog>
  );
}

function AsyncDeletion() {
  const t = useTranslations("storybook");
  const [open, setOpen] = React.useState(false);
  const [deleting, setDeleting] = React.useState(false);

  return (
    <>
      <Button
        variant="destructive"
        onClick={() => setOpen(true)}>
        {t("delete")}
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={t("deleteCharacterTitle")}
        description={t("deleteCharacterText")}
        confirmLabel={t("delete")}
        cancelLabel={t("cancel")}
        isLoading={deleting}
        onConfirm={() => {
          setDeleting(true);
          window.setTimeout(() => {
            setDeleting(false);
            setOpen(false);
          }, 1500);
        }}
      />
    </>
  );
}

/**
 * Confirmation before an action that loses data or interrupts the user. One component, two modes:
 * - with a trigger as child, it closes at once: for an immediate action;
 * - controlled with `open` / `onOpenChange`, the caller closes it: for an action that calls the server (`isLoading`
 *   blocks closing).
 * The confirm button is `destructive` unless `confirmVariant` says otherwise. It has the focus on opening, so Enter
 * confirms; with the focus on another button, Enter activates that button.
 */
const meta = { title: "UI/Overlays/ConfirmDialog", tags: ["autodocs"] } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Destructive: Story = { render: () => <Demo /> };
export const Neutral: Story = { render: () => <Demo neutral /> };
export const WithServerCall: Story = { render: () => <AsyncDeletion /> };
