"use client";

import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import ProfileLocaleSelectImmediate from "@/components/profile/ProfileLocaleSelectImmediate";
import ProfileMeasurementUnitSelectImmediate from "@/components/profile/ProfileMeasurementUnitSelectImmediate";
import ProfileShowBothUnitsSwitch from "@/components/profile/ProfileShowBothUnitsSwitch";
import ProfileNewsletterSwitch from "@/components/profile/ProfileNewsletterSwitch";
import ProfileFieldHelpSwitch from "@/components/profile/ProfileFieldHelpSwitch";
import ProfileThemeSelect from "@/components/profile/ProfileThemeSelect";
import ProfileSection from "@/components/profile/ProfileSection";
import { useTranslations } from "next-intl";
import { getStoredUserId, isReleaseNotesMuted, setReleaseNotesMuted } from "@/lib/releaseNotesSeen";

interface ProfilePreferencesSectionProps {
  onViewReleaseNotes?: () => void;
}

export default function ProfilePreferencesSection({ onViewReleaseNotes }: ProfilePreferencesSectionProps) {
  const t = useTranslations("ProfilePage");
  const [muted, setMutedState] = useState(() => isReleaseNotesMuted(getStoredUserId()));

  const handleMuteChange = (checked: boolean) => {
    setMutedState(checked);
    setReleaseNotesMuted(getStoredUserId(), checked);
  };

  return (
    <ProfileSection
      id="profile-section-preferences"
      title={t("sections.preferences")}>
      <Card
        className="flex flex-col gap-0"
        role="region"
        aria-labelledby="profile-preferences-heading">
        <h3
          id="profile-preferences-heading"
          className="sr-only">
          {t("sections.preferences")}
        </h3>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6 sm:items-end xl:grid-cols-4">
          <ProfileLocaleSelectImmediate />
          <ProfileThemeSelect />
          <ProfileMeasurementUnitSelectImmediate />
          <ProfileShowBothUnitsSwitch />
        </div>

        {/* Newsletter consent (FR-profile-gdpr) and field help display (FR-character-field-help), side
            by side from sm, both changed here without the profile edit form. */}
        <div className="grid grid-cols-1 gap-4 border-t border-border pt-4 mt-4 sm:grid-cols-2 sm:gap-6">
          <div
            role="group"
            aria-labelledby="profile-preferences-emails"
            className="flex flex-col gap-2.5">
            <span
              id="profile-preferences-emails"
              className="text-sm font-medium">
              {t("newsletter.sectionLabel")}
            </span>
            <ProfileNewsletterSwitch />
          </div>
          <div
            role="group"
            aria-labelledby="profile-preferences-character-sheet"
            className="flex flex-col gap-2.5">
            <span
              id="profile-preferences-character-sheet"
              className="text-sm font-medium">
              {t("fieldHelp.sectionLabel")}
            </span>
            <ProfileFieldHelpSwitch />
          </div>
        </div>

        {onViewReleaseNotes && (
          <div className="flex flex-col gap-2.5 border-t border-border pt-4 mt-4">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-sm font-medium">{t("releaseNotes.label")}</span>
              <Button
                variant="secondary"
                size="sm"
                className="shrink-0 text-xs"
                onClick={onViewReleaseNotes}
                aria-haspopup="dialog">
                {t("releaseNotes.openButton")}
              </Button>
              {process.env.NEXT_PUBLIC_APP_VERSION && (
                <span className="text-[11px] text-white/40 select-none">
                  Chariot v{process.env.NEXT_PUBLIC_APP_VERSION}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {/* A preference applied at once: switch, like the other preferences (FR-frontend-button-system). */}
              <Switch
                id="mute-release-notes"
                checked={muted}
                onCheckedChange={(val) => handleMuteChange(val)}
                aria-label={t("releaseNotes.muteAriaLabel")}
              />
              <Label
                htmlFor="mute-release-notes"
                className="text-sm font-medium cursor-pointer select-none">
                {t("releaseNotes.muteLabel")}
              </Label>
            </div>
          </div>
        )}
      </Card>
    </ProfileSection>
  );
}
