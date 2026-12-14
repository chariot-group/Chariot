"use client";

import type { ComponentProps, Ref } from "react";
import { Check, Pencil, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export const EMAIL_ADDRESS_FIELD_ID = "account-gate-email";
const ERROR_ID = `${EMAIL_ADDRESS_FIELD_ID}-error`;

interface EmailAddressFieldProps {
  /** Field props from the form (value, onChange, onBlur, name, ref). */
  inputProps: ComponentProps<typeof Input>;
  label: string;
  editing: boolean;
  submitting: boolean;
  error?: { message?: string };
  editLabel: string;
  saveLabel: string;
  cancelLabel: string;
  onEdit: () => void;
  onCancel: () => void;
  editButtonRef?: Ref<HTMLButtonElement>;
}

/**
 * The address of the e-mail step, shown once in a disabled field ended by an edit button. Editing
 * enables the field in place and swaps the edit button for save (submit) and cancel buttons.
 * @see FR-user-email-verification: Address shown once, editable in place
 */
export default function EmailAddressField({
  inputProps,
  label,
  editing,
  submitting,
  error,
  editLabel,
  saveLabel,
  cancelLabel,
  onEdit,
  onCancel,
  editButtonRef,
}: EmailAddressFieldProps) {
  const invalid = editing && Boolean(error);

  return (
    <Field
      data-invalid={invalid}
      orientation="vertical">
      <FieldLabel
        htmlFor={EMAIL_ADDRESS_FIELD_ID}
        className="text-xs font-normal text-muted-foreground">
        {label}
      </FieldLabel>
      {/* The buttons sit next to the field, not inside it. */}
      <div className="flex items-center gap-2">
        <Input
          {...inputProps}
          id={EMAIL_ADDRESS_FIELD_ID}
          type="email"
          autoComplete="email"
          aria-required="true"
          aria-invalid={invalid}
          aria-describedby={invalid ? ERROR_ID : undefined}
          disabled={!editing || submitting}
          // The app's standard disabled look (dimmed): read-only at a glance.
          className="flex-1"
        />
        <div className="flex shrink-0 items-center gap-2">
          {editing ? (
            <>
              <Button
                key="save"
                type="submit"
                variant="secondary"
                size="icon"
                disabled={submitting}
                aria-label={saveLabel}
                title={saveLabel}>
                <Check aria-hidden="true" />
              </Button>
              <Button
                key="cancel"
                type="button"
                variant="secondary"
                size="icon"
                onClick={onCancel}
                disabled={submitting}
                aria-label={cancelLabel}
                title={cancelLabel}>
                <X aria-hidden="true" />
              </Button>
            </>
          ) : (
            // Distinct keys: the edit button must never be reused as the submit button, or the Enter
            // that activates it would submit the field it just opened.
            <Button
              key="edit"
              ref={editButtonRef}
              type="button"
              variant="secondary"
              size="icon"
              onClick={onEdit}
              aria-label={editLabel}
              title={editLabel}>
              <Pencil aria-hidden="true" />
            </Button>
          )}
        </div>
      </div>
      {invalid && error && (
        <FieldError
          id={ERROR_ID}
          errors={[error]}
        />
      )}
    </Field>
  );
}
