import { describe, expect, it } from "vitest";
import { shouldOfferLogoutEscape } from "@/components/layout/logoutEscape";

describe("shouldOfferLogoutEscape (FR-auth-loading-skeleton, Escape hatch)", () => {
  it("nominal: shown once authenticated, and during initialization with the signed-in hint", () => {
    expect(shouldOfferLogoutEscape({ authenticated: true, knownSignedOut: false, signedInHint: false })).toBe(true);
    expect(shouldOfferLogoutEscape({ authenticated: false, knownSignedOut: false, signedInHint: true })).toBe(true);
  });

  it("edge: hidden during initialization without the hint (first visit, signed out)", () => {
    expect(shouldOfferLogoutEscape({ authenticated: false, knownSignedOut: false, signedInHint: false })).toBe(false);
  });

  it("guard: hidden while redirecting to the SSO login page, even with a stale hint", () => {
    expect(shouldOfferLogoutEscape({ authenticated: false, knownSignedOut: true, signedInHint: true })).toBe(false);
  });
});
