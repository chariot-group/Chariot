import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import * as React from "react";
import { useTranslations } from "next-intl";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  DIALOG_SECTION_BODY_CLASS,
  DIALOG_SECTION_FOOTER_CLASS,
  DIALOG_SECTION_HEADER_CLASS,
  DIALOG_SECTION_TITLE_CLASS,
  DIALOG_SECTIONED_CONTENT_CLASS,
} from "@/components/ui/dialog-sections";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function FormDialog({ open }: { open?: boolean }) {
  const uid = React.useId();
  const t = useTranslations("storybook");
  return (
    <Dialog defaultOpen={open}>
      <DialogTrigger asChild>
        <Button variant="secondary">{t("open")}</Button>
      </DialogTrigger>
      <DialogContent className="rounded-[15px] bg-card sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("duplicateTitle")}</DialogTitle>
          <DialogDescription>{t("duplicateText")}</DialogDescription>
        </DialogHeader>
        <div className="flex items-end gap-3">
          <div className="grid flex-1 gap-2">
            <Label htmlFor={`${uid}duplicate-name`}>{t("characterName")}</Label>
            <Input
              id={`${uid}duplicate-name`}
              defaultValue={t("characterNameValue")}
            />
          </div>
          <div className="grid w-20 gap-2">
            <Label htmlFor={`${uid}duplicate-count`}>{t("copies")}</Label>
            <Input
              id={`${uid}duplicate-count`}
              type="number"
              min={1}
              defaultValue={1}
            />
          </div>
        </div>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="secondary">{t("cancel")}</Button>
          </DialogClose>
          <DialogClose asChild>
            <Button>{t("duplicate")}</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function SectionedDialog() {
  const uid = React.useId();
  const t = useTranslations("storybook");
  return (
    <Dialog defaultOpen>
      <DialogTrigger asChild>
        <Button variant="secondary">{t("open")}</Button>
      </DialogTrigger>
      <DialogContent className={`${DIALOG_SECTIONED_CONTENT_CLASS} sm:max-w-md`}>
        <DialogHeader className={DIALOG_SECTION_HEADER_CLASS}>
          <DialogTitle className={DIALOG_SECTION_TITLE_CLASS}>{t("visibilityTitle")}</DialogTitle>
        </DialogHeader>
        <div className={`${DIALOG_SECTION_BODY_CLASS} flex flex-col gap-3`}>
          <DialogDescription>{t("visibilityText")}</DialogDescription>
          {(["hitPoints", "armorClass", "conditions"] as const).map((key) => (
            <div
              key={key}
              className="flex items-center gap-3">
              <Checkbox
                id={`${uid}dialog-${key}`}
                className="size-5"
              />
              <Label htmlFor={`${uid}dialog-${key}`}>{t(key)}</Label>
            </div>
          ))}
        </div>
        <DialogFooter className={DIALOG_SECTION_FOOTER_CLASS}>
          <DialogClose asChild>
            <Button variant="secondary">{t("cancel")}</Button>
          </DialogClose>
          <DialogClose asChild>
            <Button>{t("accept")}</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Long content: the dialog is capped at the screen height, header and footer stay, the body scrolls. */
function ScrollingDialog() {
  const t = useTranslations("storybook");
  return (
    <Dialog defaultOpen>
      <DialogTrigger asChild>
        <Button variant="secondary">{t("open")}</Button>
      </DialogTrigger>
      <DialogContent
        aria-describedby={undefined}
        className={`${DIALOG_SECTIONED_CONTENT_CLASS} flex max-h-[90dvh] flex-col sm:max-w-md`}>
        <DialogHeader className={DIALOG_SECTION_HEADER_CLASS}>
          <DialogTitle className={DIALOG_SECTION_TITLE_CLASS}>{t("visibilityTitle")}</DialogTitle>
        </DialogHeader>
        <div
          tabIndex={0}
          className={`${DIALOG_SECTION_BODY_CLASS} min-h-0 flex-1 overflow-y-auto`}>
          {Array.from({ length: 8 }, (_, index) => (
            <p
              key={index}
              className="py-2 text-sm">
              {t("longText")}
            </p>
          ))}
        </div>
        <DialogFooter className={DIALOG_SECTION_FOOTER_CLASS}>
          <DialogClose asChild>
            <Button variant="secondary">{t("cancel")}</Button>
          </DialogClose>
          <DialogClose asChild>
            <Button>{t("accept")}</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Server call: actions disabled, spinner on the submit, the dialog cannot be closed meanwhile. */
function SubmittingDialog() {
  const t = useTranslations("storybook");
  const [open, setOpen] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => !saving && setOpen(next)}>
      <DialogTrigger asChild>
        <Button variant="secondary">{t("open")}</Button>
      </DialogTrigger>
      <DialogContent className="rounded-[15px] bg-card sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("duplicateTitle")}</DialogTitle>
          <DialogDescription>{t("duplicateText")}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button
              variant="secondary"
              disabled={saving}>
              {t("cancel")}
            </Button>
          </DialogClose>
          <Button
            disabled={saving}
            aria-busy={saving}
            onClick={() => {
              setSaving(true);
              window.setTimeout(() => {
                setSaving(false);
                setOpen(false);
              }, 1500);
            }}>
            {saving && (
              <Loader2
                className="animate-spin"
                aria-hidden="true"
              />
            )}
            {t("duplicate")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Modal window, always with a title and a way out. Two layouts exist: the compact form dialog (e.g.
 * duplication; screens use either `bg-card` or the default background, not unified yet) and the sectioned
 * dialog (`dialog-sections.ts`: header and footer split from the body by the layout line).
 */
const meta = { title: "UI/Overlays/Dialog", tags: ["autodocs"], parameters: { docs: { story: { inline: false, height: "420px" } } } } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = { render: () => <FormDialog /> };
export const FormOpen: Story = { render: () => <FormDialog open /> };
export const Scrolling: Story = { render: () => <ScrollingDialog /> };
export const Submitting: Story = { render: () => <SubmittingDialog /> };
export const Sectioned: Story = { render: () => <SectionedDialog /> };

/** Phone width: pick another one with the viewport tool of the toolbar. */
export const Mobile: Story = {
  globals: { viewport: { value: "mobile1", isRotated: false } },
  parameters: { docs: { story: { inline: false, height: "640px" } } },
  render: () => <FormDialog open />,
};
