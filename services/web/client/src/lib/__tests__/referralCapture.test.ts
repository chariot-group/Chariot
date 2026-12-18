import { describe, expect, it } from "vitest";
import { captureReferralCode, readReferralCode, REFERRAL_CODE_STORAGE_KEY } from "@/lib/referralCapture";

function memoryStorage() {
  const values = new Map<string, string>();
  return { values, setItem: (key: string, value: string) => void values.set(key, value) };
}

/** FR-stripe-checkout — Referral System, FR-public-site: the referral link lands on the public home. */
describe("referral code capture", () => {
  it("nominal: the code of the link is kept, normalized, for the first login", () => {
    const storage = memoryStorage();
    expect(captureReferralCode("?ref= ab12cd ", storage)).toBe("AB12CD");
    expect(storage.values.get(REFERRAL_CODE_STORAGE_KEY)).toBe("AB12CD");
  });

  it("edge: no or blank `ref` stores nothing and keeps an earlier code", () => {
    const storage = memoryStorage();
    storage.setItem(REFERRAL_CODE_STORAGE_KEY, "EARLIER");
    expect(captureReferralCode("?utm_source=x", storage)).toBeNull();
    expect(captureReferralCode("?ref=%20%20", storage)).toBeNull();
    expect(storage.values.get(REFERRAL_CODE_STORAGE_KEY)).toBe("EARLIER");
    expect(readReferralCode("")).toBeNull();
  });

  it("failure: a storage error is swallowed and reported as no code", () => {
    const storage = {
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
    };
    expect(captureReferralCode("?ref=CODE", storage)).toBeNull();
  });
});
