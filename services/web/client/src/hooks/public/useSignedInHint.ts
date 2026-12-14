"use client";

import { useEffect, useState } from "react";
import { hasSignedInHint } from "@/lib/public/authLinks";

/**
 * Whether the visitor seems signed in (hint cookie), read after hydration so the server HTML stays the same for
 * everyone (cacheable). @see FR-public-site — Authentication on public pages
 */
export function useSignedInHint(): boolean {
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    setSignedIn(hasSignedInHint(document.cookie));
  }, []);
  return signedIn;
}
