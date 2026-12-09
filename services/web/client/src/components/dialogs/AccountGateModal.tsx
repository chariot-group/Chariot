"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import NameRegularizationStep from "@/components/account-gate/NameRegularizationStep";
import EmailVerificationStep from "@/components/account-gate/EmailVerificationStep";
import { useKeycloak } from "@/providers/KeycloakProvider";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { selectUser, updateUser } from "@/store/slices/userSlice";
import { getAccountGateSteps } from "@/lib/accountGate";
import type { User } from "@/types/user";

const preventClose = (event: Event) => event.preventDefault();

/**
 * Initial focus on the first field to correct. Focusing it explicitly also arms the focus trap:
 * the post-login navigation can move focus to the page behind right after the modal opens, and
 * the trap only pulls focus back to an element that was focused inside it.
 */
const focusFirstField = (event: Event) => {
  const content = event.currentTarget;
  if (!(content instanceof HTMLElement)) return;
  const field = content.querySelector<HTMLElement>("input:not([disabled]), button:not([disabled])");
  if (!field) return;
  event.preventDefault();
  field.focus();
};

export interface AccountGateModalProps {
  open: boolean;
}

/**
 * Single blocking modal shown while an account gate condition is unmet. It cannot be closed
 * (no close button, Escape or outside click) and the modal layer makes the app behind it inert;
 * logout stays available. Each correction updates the user in the store, which removes the step
 * and moves to the next one, or closes the gate.
 * @see FR-user-profile-keycloak: Irregular account regularization
 * @see FR-user-email-verification
 */
export function AccountGateModal({ open }: AccountGateModalProps) {
  const t = useTranslations("AccountGate");
  const user = useAppSelector(selectUser);
  const { logout } = useKeycloak();
  const dispatch = useAppDispatch();

  const steps = getAccountGateSteps(user);
  const step = steps[0];
  // Progress is counted from the steps found when the gate opened (« Étape 2 sur 2 »).
  const [initialTotal] = useState(steps.length);
  const total = Math.max(initialTotal, steps.length);
  const current = total - steps.length + 1;

  // Moving to the next step removes the focused control: focus the new step title instead,
  // which also announces it.
  const titleRef = useRef<HTMLHeadingElement>(null);
  // The e-mail step renders its send button in the footer, right of logout, and locks logout
  // while the address is being edited.
  const [footerSlot, setFooterSlot] = useState<HTMLDivElement | null>(null);
  const [isEditingEmail, setIsEditingEmail] = useState(false);
  const previousStep = useRef(step);
  useEffect(() => {
    if (step && previousStep.current && step !== previousStep.current) titleRef.current?.focus();
    previousStep.current = step;
  }, [step]);

  if (!open || !user || !step) return null;

  const handleSaved = (updated: User) => dispatch(updateUser(updated));

  return (
    <Dialog
      open
      onOpenChange={() => undefined}>
      <DialogContent
        showCloseButton={false}
        onEscapeKeyDown={preventClose}
        onPointerDownOutside={preventClose}
        onInteractOutside={preventClose}
        onOpenAutoFocus={focusFirstField}
        className="max-h-[calc(100dvh-2rem)] gap-6 overflow-y-auto sm:max-w-lg">
        <DialogHeader className="min-w-0 text-left">
          {total > 1 && (
            <p className="text-xs text-muted-foreground">{t("stepIndicator", { current, total })}</p>
          )}
          <DialogTitle
            ref={titleRef}
            tabIndex={-1}
            className="text-xl break-words outline-none">
            {t(`${step}.title`)}
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground break-words">
            {t(`${step}.description`)}
          </DialogDescription>
        </DialogHeader>

        {step === "name" && (
          <NameRegularizationStep
            key={user.keycloakId}
            user={user}
            onSaved={handleSaved}
          />
        )}
        {step === "email" && (
          <EmailVerificationStep
            key={user.keycloakId}
            user={user}
            onSaved={handleSaved}
            footerSlot={footerSlot}
            onEditingChange={setIsEditingEmail}
          />
        )}

        {/* Full-width structural divider (design.md: modal footer dividers use border-frame). */}
        <DialogFooter className="-mx-6 border-t border-frame px-6 pt-4 sm:items-center sm:justify-between">
          <Button
            type="button"
            variant="ghost"
            onClick={() => void logout()}
            disabled={step === "email" && isEditingEmail}
            className="w-full sm:w-auto">
            <LogOut aria-hidden="true" />
            {t("logout")}
          </Button>
          <div
            ref={setFooterSlot}
            className="contents"
          />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
