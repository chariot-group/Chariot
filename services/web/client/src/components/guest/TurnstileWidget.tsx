"use client";

import * as React from "react";

/**
 * Cloudflare Turnstile in « managed » mode, loaded on demand (only when the guest PDF dialog opens).
 * The parent asks for a token right before creating a guest sheet; each token is single-use, so the widget is reset
 * after every request. Without a site key (local development) no script is loaded and no token is sent.
 * @see FR-character-builder-guest — Anti-abuse
 */
export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";
const SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
const TOKEN_TIMEOUT_MS = 15_000;

type TurnstileApi = {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      language?: string;
      appearance?: "always" | "execute" | "interaction-only";
      callback: (token: string) => void;
      "error-callback": () => void;
      "expired-callback": () => void;
    },
  ) => string;
  reset: (id: string) => void;
  remove: (id: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let scriptPromise: Promise<TurnstileApi> | null = null;

function loadTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  scriptPromise ??= new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("turnstile missing")));
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error("turnstile script failed"));
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

export type TurnstileHandle = {
  /** A fresh token, or `null` without a site key, on failure or after the timeout (the API then refuses: retry). */
  takeToken: () => Promise<string | null>;
};

export const TurnstileWidget = React.forwardRef<TurnstileHandle, { locale: string }>(function TurnstileWidget(
  { locale },
  ref,
) {
  const container = React.useRef<HTMLDivElement>(null);
  const widgetId = React.useRef<string | null>(null);
  const token = React.useRef<string | null>(null);
  const waiters = React.useRef<((value: string | null) => void)[]>([]);

  const settle = React.useCallback((value: string | null) => {
    token.current = value;
    if (value === null) return;
    waiters.current.splice(0).forEach((resolve) => resolve(value));
  }, []);

  React.useEffect(() => {
    if (!TURNSTILE_SITE_KEY || !container.current) return;
    let cancelled = false;
    const target = container.current;
    const pending = waiters.current;
    loadTurnstile()
      .then((api) => {
        if (cancelled) return;
        widgetId.current = api.render(target, {
          sitekey: TURNSTILE_SITE_KEY,
          language: locale,
          appearance: "interaction-only",
          callback: settle,
          "error-callback": () => settle(null),
          "expired-callback": () => settle(null),
        });
      })
      .catch(() => {
        pending.splice(0).forEach((resolve) => resolve(null));
      });
    return () => {
      cancelled = true;
      if (widgetId.current) window.turnstile?.remove(widgetId.current);
      widgetId.current = null;
      pending.splice(0).forEach((resolve) => resolve(null));
    };
  }, [locale, settle]);

  React.useImperativeHandle(
    ref,
    () => ({
      takeToken: async () => {
        if (!TURNSTILE_SITE_KEY) return null;
        const value =
          token.current ??
          (await new Promise<string | null>((resolve) => {
            waiters.current.push(resolve);
            window.setTimeout(() => resolve(null), TOKEN_TIMEOUT_MS);
          }));
        // Single-use: the next request needs a new token.
        token.current = null;
        if (widgetId.current) window.turnstile?.reset(widgetId.current);
        return value;
      },
    }),
    [],
  );

  if (!TURNSTILE_SITE_KEY) return null;
  return (
    <div
      ref={container}
      className="flex justify-center empty:hidden"
    />
  );
});
