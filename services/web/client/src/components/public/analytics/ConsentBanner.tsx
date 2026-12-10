"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { disablePostHog, initPostHog, posthog } from "@/lib/public/posthog";
import { getStoredConsent, storeConsent } from "@/lib/public/analyticsConsent";
import { CONSENT_REOPEN_EVENT } from "@/constants/public/analytics";

export function ConsentBanner() {
  const t = useTranslations("public.consentBanner");
  const locale = useLocale();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Reading localStorage (browser-only) can't happen during SSR, so the
    // banner's visibility must be resolved after mount on the client.
    setVisible(getStoredConsent() === null);

    const reopen = () => setVisible(true);
    window.addEventListener(CONSENT_REOPEN_EVENT, reopen);
    return () => window.removeEventListener(CONSENT_REOPEN_EVENT, reopen);
  }, []);

  const handleChoice = (accepted: boolean) => {
    storeConsent(accepted ? "granted" : "denied");

    if (accepted) {
      void initPostHog();
      posthog.register({ locale });
      posthog.capture("$pageview", {
        $current_url: `${window.location.pathname}${window.location.search}`,
      });
    } else {
      disablePostHog();
    }

    setVisible(false);
  };

  if (!visible) return null;

  return (
    <div
      role="region"
      aria-live="polite"
      aria-label={t("title")}
      className="fixed inset-x-0 bottom-0 z-50 border-t bg-card p-4 shadow-lg sm:p-6"
    >
      <div className="mx-auto flex max-w-4xl flex-col items-center gap-4 sm:flex-row sm:justify-between">
        <p className="text-sm text-white/80">{t("description")}</p>
        <div className="flex shrink-0 gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => handleChoice(false)}
          >
            {t("decline")}
          </Button>
          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() => handleChoice(true)}>
            {t("accept")}
          </Button>
        </div>
      </div>
    </div>
  );
}
