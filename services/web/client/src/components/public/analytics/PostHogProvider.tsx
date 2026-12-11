"use client";

import { useEffect } from "react";
import { initPostHogIfConsented } from "@/lib/public/posthog";

export function PostHogProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // PostHog stays unloaded (no script, request or cookie) until consent.
    initPostHogIfConsented();
  }, []);

  return <>{children}</>;
}
