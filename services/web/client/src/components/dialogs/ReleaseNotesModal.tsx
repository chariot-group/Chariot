"use client";

import { useTranslations } from "next-intl";
import { usePathname } from "next/navigation";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { Button } from "@/components/ui/button";
import { ReleaseNotesViewer } from "@/components/releaseNotes/ReleaseNotesViewer";
import { ALL_RELEASE_NOTES, CURRENT_APP_VERSION } from "@/data/release-notes";
import type { SupportedLocale } from "@/data/release-notes";
import { locales } from "@/i18n/request";

interface ReleaseNotesModalProps {
  open: boolean;
  onClose: () => void;
}

function isSupportedLocale(value: string): value is SupportedLocale {
  return (locales as readonly string[]).includes(value);
}

/** App « What's new » popup (FR-release-notes); its content is the shared release notes viewer. */
export function ReleaseNotesModal({ open, onClose }: ReleaseNotesModalProps) {
  const t = useTranslations("releaseNotes");
  const pathname = usePathname();
  const rawLocale = pathname.split("/")[1] || "fr";
  const locale: SupportedLocale = isSupportedLocale(rawLocale) ? rawLocale : "fr";

  return (
    <Dialog
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose();
      }}>
      <DialogContent
        className="sm:max-w-[580px] lg:max-w-3xl xl:max-w-4xl max-h-[min(90dvh,720px)] flex flex-col gap-0 p-0 overflow-hidden"
        aria-describedby="release-notes-description">
        <VisuallyHidden>
          <DialogTitle>{t("title")}</DialogTitle>
        </VisuallyHidden>
        <ReleaseNotesViewer
          notes={ALL_RELEASE_NOTES}
          locale={locale}
          initialVersion={CURRENT_APP_VERSION}
          currentVersion={CURRENT_APP_VERSION}
          contentId="release-notes-description"
          labels={{
            versionsNav: t("versionsNavLabel"),
            versionSelect: t("versionSelectAriaLabel"),
            latest: t("latest"),
          }}
        />

        <div className="px-5 py-3 lg:px-8 lg:py-4 shrink-0 flex justify-end border-t border-frame">
          <Button
            onClick={onClose}
            className="w-full sm:w-auto lg:px-6">
            {t("close")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
