import { useCallback } from "react";
import { useLocale } from "next-intl";
import { checkoutHref } from "@/lib/public/authLinks";
import { Locale } from "@/i18n/request";
import { posthog } from "@/lib/public/posthog";

/**
 * Pack purchase from the home page: opens the app checkout, which asks for the login itself and resumes after it.
 * @see FR-public-site — Home page (pack purchase)
 */
export function useHomeCheckout() {
  const locale = useLocale() as Locale;

  const handleCheckout = useCallback(
    (packId: string, displayName: string) => {
      posthog.capture("pack_cta_clicked", { packId, displayName });
      window.location.href = checkoutHref(packId, displayName, locale);
    },
    [locale],
  );

  return { handleCheckout };
}
