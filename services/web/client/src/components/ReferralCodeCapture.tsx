"use client";

import { useEffect } from "react";
import { captureReferralCode } from "@/lib/referralCapture";

/**
 * Keeps the `?ref=CODE` of a referral link on the device (once, on mount), so the first login applies it.
 * Renders nothing and loads no Keycloak code: safe on public pages.
 * @see FR-public-site — Authentication on public pages
 */
export default function ReferralCodeCapture() {
  useEffect(() => {
    captureReferralCode(window.location.search, window.localStorage);
  }, []);
  return null;
}
