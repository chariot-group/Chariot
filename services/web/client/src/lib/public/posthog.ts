import type { PostHog } from "posthog-js";
import { getStoredConsent } from "@/lib/public/analyticsConsent";

const POSTHOG_KEY = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const POSTHOG_HOST =
  process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://eu.i.posthog.com";

let client: PostHog | null = null;
let loading: Promise<PostHog | null> | null = null;

/**
 * Must only be called once consent is granted: loads posthog-js on demand (never in the initial bundle of the
 * public pages), then init loads remote scripts, calls `/flags` and writes PostHog cookies
 * (FR-lp-analytics-consent-lifecycle, FR-public-site — Analytics).
 */
export function initPostHog(): Promise<PostHog | null> {
  if (!POSTHOG_KEY || typeof window === "undefined") return Promise.resolve(null);
  loading ??= import("posthog-js")
    .then(({ default: instance }) => {
      instance.init(POSTHOG_KEY, {
        api_host: POSTHOG_HOST,
        person_profiles: "identified_only",
        capture_pageview: false,
        // Withdrawal must also stop PostHog from re-writing its cookies.
        opt_out_persistence_by_default: true,
        session_recording: {
          maskAllInputs: true,
        },
      });
      instance.opt_in_capturing();
      client = instance;
      return instance;
    })
    .catch(() => {
      loading = null;
      return null;
    });
  return loading;
}

export function initPostHogIfConsented() {
  if (getStoredConsent() === "granted") void initPostHog();
}

type Properties = Record<string, unknown>;

/** Runs `action` on the PostHog client when consent is granted; nothing is loaded or sent otherwise. */
function whenConsented(action: (instance: PostHog) => void) {
  if (typeof window === "undefined" || getStoredConsent() !== "granted") return;
  void initPostHog().then((instance) => {
    if (instance) action(instance);
  });
}

/** Consent-gated PostHog facade used by the public pages. */
export const posthog = {
  capture(event: string, properties?: Properties) {
    whenConsented((instance) => instance.capture(event, properties));
  },
  register(properties: Properties) {
    whenConsented((instance) => instance.register(properties));
  },
};

/** Stops capture and removes every PostHog cookie / localStorage entry. */
export function disablePostHog() {
  if (client) {
    client.opt_out_capturing();
    client.stopSessionRecording();
  }

  try {
    Object.keys(localStorage)
      .filter((key) => key.startsWith("ph_") || key.startsWith("__ph_"))
      .forEach((key) => localStorage.removeItem(key));
    Object.keys(sessionStorage)
      .filter((key) => key.startsWith("ph_") || key.startsWith("__ph_"))
      .forEach((key) => sessionStorage.removeItem(key));
  } catch {
    // storage unavailable - nothing to clean
  }

  const hostParts = window.location.hostname.split(".");
  const domains = [""];
  for (let i = 0; i < hostParts.length - 1; i++) {
    domains.push(`; domain=.${hostParts.slice(i).join(".")}`);
  }

  document.cookie
    .split(";")
    .map((cookie) => cookie.split("=")[0].trim())
    .filter((name) => name.startsWith("ph_") || name.startsWith("__ph_"))
    .forEach((name) => {
      domains.forEach((domain) => {
        document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domain}`;
      });
    });
}

