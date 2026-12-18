"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { showToast } from "@/lib/toast";
import { useAppSelector } from "@/store/hooks";
import { selectUser } from "@/store/slices/userSlice";
import {
  consumeEmailValidationToastKey,
  EMAIL_VALIDATED_TOAST_ID,
  EMAIL_VALIDATED_TOAST_MS,
  hasEmailValidatedMarker,
  isFirstConnectionJustValidated,
  stripEmailValidatedMarker,
} from "@/lib/emailValidationToast";

/**
 * Landing after an e-mail validation: shows the « validated » toast once, whichever signal comes
 * first, the URL marker (link opened outside the registration browser, removed from the URL) or the
 * API flag of a first connection (registration completed in this browser).
 * @see FR-user-email-verification: Link landing
 */
export default function EmailValidatedParamListener() {
  const t = useTranslations("AccountGate.email.toast");
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const user = useAppSelector(selectUser);
  /** One toast per validation, even when the marker and the flag both arrive. */
  const shownRef = useRef(false);
  const strippedRef = useRef(false);
  const marked = hasEmailValidatedMarker(searchParams);
  const justValidated = isFirstConnectionJustValidated(user);

  useEffect(() => {
    if (!marked && !justValidated) return;
    if (marked && !strippedRef.current) {
      strippedRef.current = true;
      router.replace(stripEmailValidatedMarker(pathname, searchParams));
    }
    if (shownRef.current) return;
    shownRef.current = true;
    const message = t(consumeEmailValidationToastKey());
    // Next tick: on landing the toast container mounts in the same commit, after this listener,
    // and a toast emitted before it registers is lost. Not cancelled on cleanup: it is shown once
    // (shownRef), and the URL change above re-runs this effect.
    window.setTimeout(() =>
      showToast(message, "success", { toastId: EMAIL_VALIDATED_TOAST_ID, autoClose: EMAIL_VALIDATED_TOAST_MS }),
    );
  }, [marked, justValidated, pathname, router, searchParams, t]);

  return null;
}
