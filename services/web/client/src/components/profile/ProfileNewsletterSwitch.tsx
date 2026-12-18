"use client";

import { useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import NewsletterUnsubscribeDialog from "@/components/profile/NewsletterUnsubscribeDialog";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/useToast";
import { saveNewsletterChange, type NewsletterUpdateDto } from "@/lib/newsletter";
import UserService from "@/services/UserService";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { updateUser } from "@/store/slices/userSlice";

/**
 * Newsletter switch of the profile Preferences card: subscribing is immediate, unsubscribing goes
 * through a confirmation dialog with optional reasons.
 * @see FR-profile-gdpr: Newsletter consent
 */
export default function ProfileNewsletterSwitch() {
  const t = useTranslations("ProfilePage.newsletter");
  const dispatch = useAppDispatch();
  // A user without the field (or not loaded yet) reads as not subscribed
  const subscribed = useAppSelector((state) => state.user.user?.newsletterOptIn) === true;
  const toast = useToast();
  const [isSaving, setIsSaving] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);

  /** Saves the change; the switch only moves once the API confirms it. */
  const save = useCallback(
    async (update: NewsletterUpdateDto): Promise<boolean> => {
      setIsSaving(true);
      try {
        return await saveNewsletterChange(update, {
          send: (body) => UserService.updateNewsletter(body),
          onSaved: (user) => dispatch(updateUser(user)),
          notifySuccess: (optIn) => toast.success(t(optIn ? "subscribedToast" : "unsubscribedToast")),
          notifyError: () => toast.error(t("errorToast")),
        });
      } finally {
        setIsSaving(false);
      }
    },
    [dispatch, toast, t],
  );

  const handleCheckedChange = (checked: boolean) => {
    if (checked) {
      void save({ optIn: true });
    } else {
      setDialogOpen(true);
    }
  };

  const handleConfirmUnsubscribe = async (payload: NewsletterUpdateDto) => {
    if (await save(payload)) setDialogOpen(false);
  };

  return (
    <div className="flex items-center gap-2">
      <Switch
        id="profile-newsletter-switch"
        checked={subscribed}
        onCheckedChange={handleCheckedChange}
        disabled={isSaving}
        aria-busy={isSaving}
      />
      <Label
        htmlFor="profile-newsletter-switch"
        className="text-sm font-medium cursor-pointer">
        {t("switchLabel")}
      </Label>
      <NewsletterUnsubscribeDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onConfirm={handleConfirmUnsubscribe}
        isSubmitting={isSaving}
      />
    </div>
  );
}
