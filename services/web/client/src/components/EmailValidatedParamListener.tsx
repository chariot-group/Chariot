"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { showToast } from "@/lib/toast";
import {
  consumeEmailValidationToastKey,
  EMAIL_VALIDATED_TOAST_ID,
  EMAIL_VALIDATED_TOAST_MS,
  hasEmailValidatedMarker,
  stripEmailValidatedMarker,
} from "@/lib/emailValidationToast";

/**
 * Landing from the e-mail validation link: shows the « validated » toast once and removes the
 * marker from the URL.
 * @see FR-user-email-verification: Link landing
 */
export default function EmailValidatedParamListener() {
  const t = useTranslations("AccountGate.email.toast");
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const handledRef = useRef(false);
  const marked = hasEmailValidatedMarker(searchParams);

  useEffect(() => {
    if (!marked || handledRef.current) return;
    handledRef.current = true;
    const message = t(consumeEmailValidationToastKey());
    // Next tick: on landing the toast container mounts in the same commit, after this listener,
    // and a toast emitted before it registers is lost. Not cancelled on cleanup: the marker is
    // handled once (handledRef), and the URL change below re-runs this effect.
    window.setTimeout(() =>
      showToast(message, "success", { toastId: EMAIL_VALIDATED_TOAST_ID, autoClose: EMAIL_VALIDATED_TOAST_MS }),
    );
    router.replace(stripEmailValidatedMarker(pathname, searchParams));
  }, [marked, pathname, router, searchParams, t]);

  return null;
}
