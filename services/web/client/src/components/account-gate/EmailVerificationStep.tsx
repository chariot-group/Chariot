"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import EmailAddressField from "@/components/account-gate/EmailAddressField";
import { makeZodMessages } from "@/lib/zodErrorMap";
import {
  getCooldownSecondsLeft,
  getEmailChangeErrorKey,
  isRecentVerificationSend,
  isSameEmail,
} from "@/lib/accountGate";
import {
  consumeEmailValidationToastKey,
  EMAIL_VALIDATED_TOAST_ID,
  EMAIL_VALIDATED_TOAST_MS,
  markEmailChanged,
} from "@/lib/emailValidationToast";
import { getKeycloakInstance } from "@/lib/keycloakInstance";
import { announceEmailValidated, onEmailValidatedElsewhere } from "@/lib/accountStatusSync";
import { showToast } from "@/lib/toast";
import UserService from "@/services/UserService";
import type { User } from "@/types/user";

/** How often the step re-checks the status while waiting for the link to be used. */
export const EMAIL_VERIFICATION_POLL_MS = 5000;

const COOLDOWN_MS = 60_000;

type Feedback = "sent" | "cooldown" | "failed" | null;

interface EmailVerificationStepProps {
  user: User;
  /** Receives the refreshed user: the gate re-evaluates its steps from it. */
  onSaved: (user: User) => void;
  /** Gate footer node: the send button is rendered there, right of logout. */
  footerSlot?: HTMLElement | null;
  /** Reports address editing, during which the gate disables logout. */
  onEditingChange?: (editing: boolean) => void;
}

/**
 * E-mail validation step of the account gate: shows the address once (editable in place), sends
 * or resends the Keycloak link with a visible cooldown, and releases the gate as soon as the API
 * reports the address validated (polling, window focus and a signal from the other tabs: there is no
 * manual « I already validated » action), with a « validated » toast.
 * @see FR-user-email-verification
 */
export default function EmailVerificationStep({
  user,
  onSaved,
  footerSlot,
  onEditingChange,
}: EmailVerificationStepProps) {
  const t = useTranslations("AccountGate.email");
  const tEdit = useTranslations("ProfilePage.editProfile");
  const tZod = useTranslations("zodErrors");

  const sentAt = user.accountStatus?.verificationEmailSentAt;
  const [availableAt, setAvailableAt] = useState<number | null>(() =>
    sentAt ? new Date(sentAt).getTime() + COOLDOWN_MS : null,
  );
  const [now, setNow] = useState(() => Date.now());
  // « Resend » only when a mail left recently: an old send date is not a mail the user waits for.
  const [sentRecently] = useState(() => isRecentVerificationSend(sentAt, Date.now()));
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [isSending, setIsSending] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const editButtonRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  /** Set when the editor closes, so focus goes back to the edit button. */
  const restoreFocusRef = useRef(false);

  const secondsLeft = getCooldownSecondsLeft(availableAt, now);
  const hasBeenSent = sentRecently || feedback === "sent";

  // Countdown tick, only while a cooldown runs.
  useEffect(() => {
    if (secondsLeft <= 0) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [secondsLeft]);

  const onSavedRef = useRef(onSaved);
  useEffect(() => {
    onSavedRef.current = onSaved;
  }, [onSaved]);

  const onEditingChangeRef = useRef(onEditingChange);
  useEffect(() => {
    onEditingChangeRef.current = onEditingChange;
  }, [onEditingChange]);
  useEffect(() => {
    onEditingChangeRef.current?.(isEditing);
  }, [isEditing]);
  // The step leaves the gate (validated): logout must not stay disabled.
  useEffect(() => () => onEditingChangeRef.current?.(false), []);

  /** Re-reads the status from the API; once validated, refreshes the token before releasing. */
  const checkStatus = useCallback(async (): Promise<boolean> => {
    try {
      const fresh = await UserService.getCurrentUser();
      if (fresh.accountStatus?.emailVerified) {
        await getKeycloakInstance()
          ?.updateToken(-1)
          .catch(() => undefined);
        // The other tabs waiting on the gate release at once (FR-user-email-verification)
        announceEmailValidated(fresh.keycloakId);
        showToast(t(`toast.${consumeEmailValidationToastKey()}`), "success", {
          toastId: EMAIL_VALIDATED_TOAST_ID,
          autoClose: EMAIL_VALIDATED_TOAST_MS,
        });
        onSavedRef.current(fresh);
        return true;
      }
    } catch {
      // Transient error: the next poll retries.
    }
    return false;
  }, [t]);

  useEffect(() => {
    const id = window.setInterval(() => void checkStatus(), EMAIL_VERIFICATION_POLL_MS);
    const onFocus = () => {
      if (document.visibilityState === "visible") void checkStatus();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    // Another tab saw the validation: re-check now instead of waiting for the (throttled) poll
    const unsubscribe = onEmailValidatedElsewhere(user.keycloakId, () => void checkStatus());
    return () => {
      unsubscribe();
      window.clearInterval(id);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, [checkStatus, user.keycloakId]);

  const send = async () => {
    setIsSending(true);
    const outcome = await UserService.sendVerificationEmail();
    setIsSending(false);
    setNow(Date.now());
    if (outcome.status === "alreadyVerified") {
      await checkStatus();
      return;
    }
    if (outcome.status === "sent" || outcome.status === "cooldown") {
      setAvailableAt(Date.now() + outcome.retryAfterSeconds * 1000);
    }
    setFeedback(outcome.status === "sent" ? "sent" : outcome.status === "cooldown" ? "cooldown" : "failed");
  };

  const schema = useMemo(() => {
    const zm = makeZodMessages(tZod);
    return z.object({ email: z.string().trim().min(1, zm.required()).email(zm.email()) });
  }, [tZod]);
  const form = useForm<{ email: string }>({
    resolver: zodResolver(schema),
    defaultValues: { email: user.email ?? "" },
  });

  // The field shows the current address whenever it is not being edited.
  useEffect(() => {
    if (!isEditing) form.reset({ email: user.email ?? "" });
  }, [form, isEditing, user.email]);

  const closeEditor = () => {
    restoreFocusRef.current = true;
    setIsEditing(false);
  };

  // Focus follows the swap: into the field when it opens, back to the edit button when it closes.
  useEffect(() => {
    if (isEditing) {
      // Next frame: the Enter that activated the edit button must not reach the field and submit it.
      const id = window.requestAnimationFrame(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      });
      return () => window.cancelAnimationFrame(id);
    }
    if (restoreFocusRef.current) {
      restoreFocusRef.current = false;
      editButtonRef.current?.focus();
    }
  }, [isEditing]);

  const onFieldKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== "Escape") return;
    // Escape leaves the field only; the gate modal itself never closes.
    event.preventDefault();
    event.stopPropagation();
    closeEditor();
  };

  const changeEmail = async ({ email }: { email: string }) => {
    // Unchanged address: nothing to save or send, just leave the field.
    if (isSameEmail(email, user.email)) {
      closeEditor();
      return;
    }
    try {
      const updated = await UserService.updateCurrentUser({ email });
      markEmailChanged();
      closeEditor();
      setFeedback("sent");
      setAvailableAt(Date.now() + COOLDOWN_MS);
      setNow(Date.now());
      onSavedRef.current(updated);
    } catch (error) {
      form.setError("email", { type: "manual", message: tEdit(getEmailChangeErrorKey(error)) });
    }
  };

  const feedbackMessage =
    feedback === "sent"
      ? t("feedback.sent", { email: user.email })
      : feedback === "cooldown"
        ? t("feedback.cooldown")
        : feedback === "failed"
          ? t("feedback.failed")
          : "";

  const sendButton = (
    <Button
      type="button"
      onClick={() => void send()}
      disabled={isSending || secondsLeft > 0 || isEditing}
      className="w-full sm:w-auto">
      {/* The countdown lives in the label until the button re-enables. */}
      {isSending
        ? t("sending")
        : secondsLeft > 0
          ? t(hasBeenSent ? "resendIn" : "sendIn", { seconds: secondsLeft })
          : hasBeenSent
            ? t("resend")
            : t("send")}
    </Button>
  );

  return (
    <div className="flex flex-col gap-4">
      <form
        noValidate
        aria-busy={form.formState.isSubmitting}
        onSubmit={form.handleSubmit(changeEmail)}>
        <Controller
          name="email"
          control={form.control}
          render={({ field, fieldState }) => (
            <EmailAddressField
              inputProps={{
                ...field,
                ref: (element: HTMLInputElement | null) => {
                  field.ref(element);
                  inputRef.current = element;
                },
                onKeyDown: onFieldKeyDown,
              }}
              label={hasBeenSent ? t("sentTo") : t("address")}
              editing={isEditing}
              submitting={form.formState.isSubmitting}
              error={fieldState.error}
              editLabel={t("editAddress")}
              saveLabel={t("saveAddress")}
              cancelLabel={t("cancelChange")}
              onEdit={() => setIsEditing(true)}
              onCancel={closeEditor}
              editButtonRef={editButtonRef}
            />
          )}
        />
      </form>

      {/* Polite live region: announces send results once, never the per-second countdown. */}
      <p
        role="status"
        aria-live="polite"
        className={feedback === "failed" ? "text-destructive text-sm" : "text-sm text-muted-foreground"}>
        {feedbackMessage}
      </p>

      {footerSlot ? createPortal(sendButton, footerSlot) : sendButton}
    </div>
  );
}
