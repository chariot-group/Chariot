"use client";

import { useEffect, useId, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DIALOG_SECTIONED_CONTENT_CLASS,
  DIALOG_SECTION_BODY_CLASS,
  DIALOG_SECTION_FOOTER_CLASS,
  DIALOG_SECTION_HEADER_CLASS,
  DIALOG_SECTION_TITLE_CLASS,
} from "@/components/ui/dialog-sections";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  NEWSLETTER_COMMENT_MAX_LENGTH,
  NEWSLETTER_UNSUBSCRIBE_REASONS,
  buildNewsletterUnsubscribe,
  type NewsletterUnsubscribeReason,
  type NewsletterUpdateDto,
  type UnsubscribeFormError,
} from "@/lib/newsletter";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Sends the opt-out; the dialog stays open while it runs and if it fails. */
  onConfirm: (payload: NewsletterUpdateDto) => Promise<void>;
  isSubmitting: boolean;
}

/**
 * Confirmation of a newsletter opt-out with optional reasons (« Other » needs a text).
 * @see FR-profile-gdpr: Newsletter consent
 */
export default function NewsletterUnsubscribeDialog({ open, onOpenChange, onConfirm, isSubmitting }: Props) {
  const t = useTranslations("ProfilePage.newsletter");
  const id = useId();
  const [selected, setSelected] = useState<NewsletterUnsubscribeReason[]>([]);
  const [otherText, setOtherText] = useState("");
  const [error, setError] = useState<UnsubscribeFormError | null>(null);

  // Each opening starts from an empty form
  useEffect(() => {
    if (open) {
      setSelected([]);
      setOtherText("");
      setError(null);
    }
  }, [open]);

  const otherChecked = selected.includes("other");
  const otherFieldId = `${id}-other`;
  const otherErrorId = `${id}-other-error`;
  const reasonsHintId = `${id}-reasons-hint`;
  const hasReason = selected.length > 0;

  const toggle = (reason: NewsletterUnsubscribeReason, checked: boolean) => {
    setSelected((current) => (checked ? [...current, reason] : current.filter((item) => item !== reason)));
    if (reason === "other") setError(null);
  };

  const handleConfirm = async () => {
    const result = buildNewsletterUnsubscribe(selected, otherText);
    if ("error" in result) {
      setError(result.error);
      document.getElementById(otherFieldId)?.focus();
      return;
    }
    await onConfirm(result.payload);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!isSubmitting) onOpenChange(next);
      }}>
      <DialogContent className={`${DIALOG_SECTIONED_CONTENT_CLASS} sm:max-w-md bg-card`}>
        <DialogHeader className={DIALOG_SECTION_HEADER_CLASS}>
          <DialogTitle className={DIALOG_SECTION_TITLE_CLASS}>{t("unsubscribeTitle")}</DialogTitle>
        </DialogHeader>
        <div className={`${DIALOG_SECTION_BODY_CLASS} flex flex-col gap-4`}>
          <DialogDescription>{t("unsubscribeDescription")}</DialogDescription>
          <fieldset
            className="flex flex-col gap-3"
            aria-describedby={reasonsHintId}>
            <legend className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              {t("reasonsLegend")}
            </legend>
            {/* At least one reason is required: Confirm stays disabled until one is ticked (FR-profile-gdpr). */}
            <p
              id={reasonsHintId}
              className="-mt-1 mb-1 text-xs text-muted-foreground">
              {t("reasonsHint")}
            </p>
            {NEWSLETTER_UNSUBSCRIBE_REASONS.map((reason) => {
              const checkboxId = `${id}-${reason}`;
              return (
                <div
                  key={reason}
                  className="flex items-center gap-2">
                  <Checkbox
                    id={checkboxId}
                    checked={selected.includes(reason)}
                    onCheckedChange={(checked) => toggle(reason, checked === true)}
                    disabled={isSubmitting}
                  />
                  <Label
                    htmlFor={checkboxId}
                    className="text-sm font-normal cursor-pointer">
                    {t(`reasons.${reason}`)}
                  </Label>
                </div>
              );
            })}
            {otherChecked && (
              <div className="flex flex-col gap-2 pl-6">
                <Label
                  htmlFor={otherFieldId}
                  className="text-sm">
                  {t("otherLabel")}
                </Label>
                <Textarea
                  id={otherFieldId}
                  value={otherText}
                  onChange={(event) => {
                    setOtherText(event.target.value);
                    if (error) setError(null);
                  }}
                  maxLength={NEWSLETTER_COMMENT_MAX_LENGTH}
                  // Fixed size: neither the user nor the content resizes it (FR-profile-gdpr)
                  className="field-sizing-fixed h-24 min-h-24 resize-none overflow-y-auto"
                  required
                  aria-required="true"
                  aria-invalid={error ? true : undefined}
                  aria-describedby={error ? otherErrorId : undefined}
                  disabled={isSubmitting}
                  autoFocus
                />
                {error && (
                  <p
                    id={otherErrorId}
                    role="alert"
                    className="text-sm text-destructive">
                    {t(`errors.${error}`, { max: NEWSLETTER_COMMENT_MAX_LENGTH })}
                  </p>
                )}
              </div>
            )}
          </fieldset>
        </div>
        <DialogFooter className={DIALOG_SECTION_FOOTER_CLASS}>
          <Button
            type="button"
            variant="secondary"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}>
            {t("cancel")}
          </Button>
          <Button
            type="button"
            onClick={handleConfirm}
            disabled={isSubmitting || !hasReason}
            aria-busy={isSubmitting}>
            {t("confirmUnsubscribe")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
