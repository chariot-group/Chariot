import { getStoredConsent } from "@/lib/public/analyticsConsent";

/**
 * Builder funnel events sent from the app (FR-public-site — Analytics). The consent given on the public pages
 * covers the app (same domain); without it nothing is loaded. PostHog is fetched on demand, never in the initial
 * bundle of the app. Properties never carry a guest token, sheet content or personal data.
 */
export type FunnelEvent =
  | "builder_started"
  | "builder_summary_reached"
  | "guest_pdf_downloaded"
  | "guest_sign_in_clicked"
  | "guest_sheet_saved";

export function trackFunnel(event: FunnelEvent, properties?: Record<string, string | number | boolean>): void {
  if (typeof window === "undefined" || getStoredConsent() !== "granted") return;
  void import("@/lib/public/posthog")
    .then(({ initPostHog, posthog }) => {
      initPostHog();
      posthog.capture(event, properties);
    })
    .catch(() => undefined);
}
