"use client";

import * as React from "react";
import { useTranslations } from "next-intl";

import { Button, type ButtonVariant } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export interface ConfirmDialogProps {
  /** Trigger of an uncontrolled dialog (e.g. a Button). Omit it when `open` drives the dialog. */
  children?: React.ReactNode;
  /** Controlled state: the dialog then stays open on confirm, the caller closes it once the action succeeded. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  title: string;
  description: string;
  /** Defaults to the translated « Confirm ». */
  confirmLabel?: string;
  /** Defaults to the translated « Cancel ». */
  cancelLabel?: string;
  confirmVariant?: ButtonVariant;
  /** Disables both buttons and blocks closing while the action runs. */
  isLoading?: boolean;
  onConfirm: () => void | Promise<void>;
}

export function ConfirmDialog({
  children,
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel,
  confirmVariant = "destructive",
  isLoading = false,
  onConfirm,
}: ConfirmDialogProps) {
  const tUi = useTranslations("ui");
  const [ownOpen, setOwnOpen] = React.useState(false);
  const isControlled = open !== undefined;
  const confirmRef = React.useRef<HTMLButtonElement>(null);

  const setOpen = (nextOpen: boolean) => {
    if (!nextOpen && isLoading) return;
    if (!isControlled) setOwnOpen(nextOpen);
    onOpenChange?.(nextOpen);
  };

  const handleConfirm = () => {
    void onConfirm();
    if (!isControlled) setOpen(false);
  };

  // FR-sidebar-context-actions (Confirmation dialogs): Enter follows the focus. A focused button keeps its own
  // action; elsewhere in the dialog, outside text fields, Enter confirms.
  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key !== "Enter" || isLoading) return;
    // A key still held from the trigger must not confirm.
    if (event.repeat) {
      event.preventDefault();
      return;
    }
    const target = event.target as HTMLElement | null;
    if (target?.closest("button, a, input, textarea, select, [contenteditable='true']")) return;
    event.preventDefault();
    handleConfirm();
  };

  return (
    <Dialog
      open={isControlled ? open : ownOpen}
      onOpenChange={setOpen}>
      {children ? <DialogTrigger asChild>{children}</DialogTrigger> : null}
      <DialogContent
        className="rounded-[15px] bg-card sm:max-w-sm"
        onKeyDown={handleKeyDown}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          confirmRef.current?.focus();
        }}
        onEscapeKeyDown={(event) => {
          if (isLoading) event.preventDefault();
        }}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            type="button"
            variant="secondary"
            disabled={isLoading}
            onClick={() => setOpen(false)}>
            {cancelLabel ?? tUi("cancel")}
          </Button>
          <Button
            ref={confirmRef}
            type="button"
            variant={confirmVariant}
            disabled={isLoading}
            onClick={handleConfirm}>
            {confirmLabel ?? tUi("confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
