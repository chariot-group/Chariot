"use client";

import { useEffect, useRef, useState } from "react";
import { useUser } from "@/hooks/useUser";
import { getAccountGateSteps } from "@/lib/accountGate";
import { refreshBeforeGate } from "@/lib/accountStatusSync";
import { LazyAccountGateModal } from "@/components/lazy/lazyDialogs";

/**
 * Loads the current user and opens the blocking account gate while a condition is unmet.
 * The modal code is fetched only for blocked accounts (FR-web-first-load-performance). It fails
 * open: no user, a failed fetch or a failed modal load never locks the application.
 * The user persisted in the browser may be stale: before opening, it is re-read once from the API
 * (FR-user-email-verification: Prompt release after validation).
 * @see FR-user-profile-keycloak: Irregular account regularization
 */
export default function AccountGateProvider() {
  const { user, refreshUser } = useUser({ autoFetch: true });
  const [loadFailed, setLoadFailed] = useState(false);
  const blocked = getAccountGateSteps(user).length > 0;
  // Decided on a fresh status, read once per mount: the gate then follows the store
  const [freshChecked, setFreshChecked] = useState(false);
  const refreshStartedRef = useRef(false);

  useEffect(() => {
    if (!blocked || refreshStartedRef.current) return;
    refreshStartedRef.current = true;
    void refreshBeforeGate(user, refreshUser).then(() => setFreshChecked(true));
  }, [blocked, user, refreshUser]);

  const open = blocked && freshChecked && !loadFailed;
  if (!open) return null;

  return (
    <LazyAccountGateModal
      open={open}
      onOpenChange={(nextOpen) => {
        // Only fired when the modal code fails to load: stop retrying in a loop.
        if (!nextOpen) setLoadFailed(true);
      }}
    />
  );
}
