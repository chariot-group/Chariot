import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import * as React from "react";
import { useTranslations } from "next-intl";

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
            <Button>{t("accept")}</Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Modal window. Two layouts exist: the compact form dialog (`bg-card`, e.g. duplication) and the sectioned dialog (`dialog-sections.ts`: header and footer split from the body by the layout line).
 */
const meta = { title: "UI/Overlays/Dialog", tags: ["autodocs"], parameters: { docs: { story: { inline: false, height: "420px" } } } } satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const Closed: Story = { render: () => <FormDialog /> };
export const FormOpen: Story = { render: () => <FormDialog open /> };
export const Sectioned: Story = { render: () => <SectionedDialog /> };
