import { describe, expect, it } from "vitest";
import { isEmailNotVerifiedError } from "@/services/ApiService";

// @see FR-user-email-verification
describe("isEmailNotVerifiedError", () => {
  it("nominal: recognizes the gate 403", () => {
    expect(isEmailNotVerifiedError({ response: { status: 403, data: { code: "EMAIL_NOT_VERIFIED" } } })).toBe(true);
  });

  it("edge: another 403 is not the e-mail gate", () => {
    expect(isEmailNotVerifiedError({ response: { status: 403, data: { detail: "Forbidden" } } })).toBe(false);
  });

  it("failure: network errors and non-errors are ignored", () => {
    expect(isEmailNotVerifiedError({ message: "Network Error" })).toBe(false);
    expect(isEmailNotVerifiedError(undefined)).toBe(false);
  });
});
