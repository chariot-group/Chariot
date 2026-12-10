export const ANALYTICS_CONSENT_KEY = "lp_analytics_consent";

export const CONSENT_REOPEN_EVENT = "lp:consent-reopen";

const MONTH_MS = 30 * 24 * 60 * 60 * 1000;

export const CONSENT_TTL_MS = {
  granted: 13 * MONTH_MS,
  denied: 6 * MONTH_MS,
} as const;

export type AnalyticsConsent = "granted" | "denied";
