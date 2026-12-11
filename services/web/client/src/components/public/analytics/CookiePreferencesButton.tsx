"use client";

import { useTranslations } from "next-intl";
import { reopenConsentBanner } from "@/lib/public/analyticsConsent";

export function CookiePreferencesButton({ className }: { className?: string }) {
  const t = useTranslations("public.footer");

  return (
    <button
      type="button"
      onClick={reopenConsentBanner}
      className={`text-left cursor-pointer ${className ?? ""}`}
    >
      {t("cookiePreferences")}
    </button>
  );
}
