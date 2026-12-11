"use client";

import { useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/useToast";
import { isFieldHelpShown, saveFieldHelpPreference } from "@/lib/fieldHelpPreference";
import UserService from "@/services/UserService";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { updateUser } from "@/store/slices/userSlice";

/**
 * Switch of the profile Preferences card showing or hiding the « ? » help of the character sheet
 * fields. Saved at once; on failure the switch stays as it was and an error toast is shown.
 * @see FR-character-field-help: Display preference
 */
export default function ProfileFieldHelpSwitch() {
  const t = useTranslations("ProfilePage.fieldHelp");
  const dispatch = useAppDispatch();
  const toast = useToast();
  const shown = useAppSelector((state) => isFieldHelpShown(state.user.user));
  const [isSaving, setIsSaving] = useState(false);

  const handleCheckedChange = useCallback(
    async (checked: boolean) => {
      setIsSaving(true);
      try {
        await saveFieldHelpPreference(checked, {
          send: (showFieldHelp) => UserService.updateCurrentUser({ showFieldHelp }),
          onSaved: (user) => dispatch(updateUser(user)),
          notifyError: () => toast.error(t("errorToast")),
        });
      } finally {
        setIsSaving(false);
      }
    },
    [dispatch, toast, t],
  );

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-2">
        <Switch
          id="profile-field-help-switch"
          checked={shown}
          onCheckedChange={(checked) => void handleCheckedChange(checked)}
          disabled={isSaving}
          aria-busy={isSaving}
          aria-describedby="profile-field-help-hint"
        />
        <Label
          htmlFor="profile-field-help-switch"
          className="text-sm font-medium cursor-pointer">
          {t("switchLabel")}
        </Label>
      </div>
      <p
        id="profile-field-help-hint"
        className="text-xs text-muted-foreground">
        {t("hint")}
      </p>
    </div>
  );
}
