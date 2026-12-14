import {
  ANALYTICS_CONSENT_KEY,
  CONSENT_REOPEN_EVENT,
  CONSENT_TTL_MS,
  type AnalyticsConsent,
} from "@/constants/public/analytics";

type StoredConsent = { value: AnalyticsConsent; at: number };

/** Returns the stored choice, or null when missing, malformed or expired. */
export function getStoredConsent(): AnalyticsConsent | null {
  try {
    const raw = localStorage.getItem(ANALYTICS_CONSENT_KEY);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as Partial<StoredConsent>;
    if (
      (parsed.value !== "granted" && parsed.value !== "denied") ||
      typeof parsed.at !== "number"
    ) {
      return null;
    }

    if (Date.now() - parsed.at > CONSENT_TTL_MS[parsed.value]) {
      localStorage.removeItem(ANALYTICS_CONSENT_KEY);
      return null;
    }

    return parsed.value;
  } catch {
    // Legacy plain-string value, invalid JSON or storage unavailable.
    return null;
  }
}

export function storeConsent(value: AnalyticsConsent) {
  try {
    const entry: StoredConsent = { value, at: Date.now() };
    localStorage.setItem(ANALYTICS_CONSENT_KEY, JSON.stringify(entry));
  } catch {
    // ignore storage failures - the choice still applies for this session
  }
}

export function reopenConsentBanner() {
  window.dispatchEvent(new Event(CONSENT_REOPEN_EVENT));
}
