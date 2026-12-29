import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import * as React from "react";
import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";

import { NameLabelField } from "@/components/dialogs/NameLabelField";
import ToastContainer from "@/components/ToastContainer";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { isNameLabelValid } from "@/lib/nameLabel";
import { showToast } from "@/lib/toast";

/** Creation dialog, as `CreateGroupDialog`: reset on close, Enter submits, locked while saving, toast on success. */
function CreateDialog({ rejected }: { rejected?: boolean }) {
  const uid = React.useId();
  const t = useTranslations("storybook");
  const tCommon = useTranslations("common");
  const [open, setOpen] = React.useState(false);
  const [name, setName] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [serverError, setServerError] = React.useState(false);

  const handleOpenChange = (next: boolean) => {
    if (saving) return;
    setOpen(next);
    if (!next) {
      setName("");
      setServerError(false);
    }
  };

  const create = () => {
    if (saving || !isNameLabelValid(name)) return;
    setSaving(true);
    window.setTimeout(() => {
      setSaving(false);
      if (rejected) {
        setServerError(true);
        return;
      }
      showToast(t("groupCreated", { name: name.trim() }), "success");
      setOpen(false);
      setName("");
    }, 1000);
  };

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={handleOpenChange}>
        <DialogTrigger asChild>
          <Button variant="primary">{t("createGroup")}</Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-106.25">
          <DialogHeader>
            <DialogTitle>{t("createGroup")}</DialogTitle>
            <DialogDescription>{t("createGroupText")}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <NameLabelField
              id={`${uid}group-name`}
              label={t("groupName")}
              value={name}
              onChange={(value) => {
                setName(value);
                setServerError(false);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  create();
                }
              }}
              disabled={saving}
              autoFocus
              serverError={serverError}
            />
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button
                variant="secondary"
                disabled={saving}>
                {tCommon("cancel")}
              </Button>
            </DialogClose>
            <Button
              onClick={create}
              disabled={saving || !isNameLabelValid(name)}>
              {saving && (
                <Loader2
                  className="animate-spin"
                  aria-hidden="true"
                />
              )}
              {tCommon("save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <ToastContainer />
    </>
  );
}

/**
 * Template of a creation or edit dialog: field component with its error, Cancel then submit, both locked
 * while saving, `showToast` for the result. A server rejection of a field is shown under that field.
 */
const meta = {
  title: "UI/Templates/FormDialog",
  tags: ["autodocs"],
  parameters: { docs: { story: { inline: false, height: "460px" } } },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Create: Story = { render: () => <CreateDialog /> };
export const RejectedByServer: Story = { render: () => <CreateDialog rejected /> };

/** Phone width: pick another one with the viewport tool of the toolbar. */
export const Mobile: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
  parameters: { docs: { story: { inline: false, height: "640px" } } },
  render: () => <CreateDialog />,
};
