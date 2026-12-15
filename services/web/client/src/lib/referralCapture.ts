/**
 * Referral code carried by a referral link (`?ref=CODE`), kept on the device until the first login applies it.
 * Shared by the public site (the profile referral link lands on the public home) and the app shell.
 * @see FR-stripe-checkout — Referral System, FR-public-site — Authentication on public pages
 */
export const REFERRAL_CODE_STORAGE_KEY = "chariot_referral_code";

/** Normalized referral code of a query string (`?ref=abc` → `ABC`), or `null` when absent or blank. */
export function readReferralCode(search: string): string | null {
  const code = new URLSearchParams(search).get("ref")?.trim().toUpperCase();
  return code ? code : null;
}

/**
 * Stores the referral code of `search`, if any; a later link replaces an earlier code. Storage errors (private mode,
 * quota) are ignored: the visitor simply loses the discount. Returns the stored code.
 */
export function captureReferralCode(search: string, storage: Pick<Storage, "setItem">): string | null {
  const code = readReferralCode(search);
  if (!code) return null;
  try {
    storage.setItem(REFERRAL_CODE_STORAGE_KEY, code);
    return code;
  } catch {
    return null;
  }
}
