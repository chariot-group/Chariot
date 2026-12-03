import { describe, expect, it } from "vitest";
import {
  buildNameCorrection,
  getAccountGateSteps,
  getCooldownSecondsLeft,
  getEmailChangeErrorKey,
  getInvalidNameFields,
  isRecentVerificationSend,
  isSameEmail,
  isAccountGatePending,
} from "@/lib/accountGate";
import type { User } from "@/types/user";

// @see FR-user-profile-keycloak: Irregular account regularization
const baseUser: User = {
  keycloakId: "abc-123",
  email: "user@example.com",
  username: "adventurer",
  firstName: "Jean",
  lastName: "1",
  balance: 0,
  history: [],
};

describe("accountGate — getAccountGateSteps", () => {
  it("nominal: an irregular account gets the name step", () => {
    expect(getAccountGateSteps({ ...baseUser, accountStatus: { invalidFields: ["lastName"] } })).toEqual(["name"]);
  });

  it("edge: a regular account is not gated", () => {
    expect(getAccountGateSteps({ ...baseUser, accountStatus: { invalidFields: [] } })).toEqual([]);
  });

  it("failure: fails open without user or without status from the API", () => {
    expect(getAccountGateSteps(null)).toEqual([]);
    expect(getAccountGateSteps(undefined)).toEqual([]);
    expect(getAccountGateSteps(baseUser)).toEqual([]);
  });
});

// @see FR-user-email-verification
describe("accountGate — e-mail step", () => {
  it("nominal: an unverified address gets the e-mail step", () => {
    expect(
      getAccountGateSteps({ ...baseUser, accountStatus: { invalidFields: [], emailVerified: false } }),
    ).toEqual(["email"]);
  });

  it("edge: names come before the e-mail in one gate", () => {
    expect(
      getAccountGateSteps({ ...baseUser, accountStatus: { invalidFields: ["lastName"], emailVerified: false } }),
    ).toEqual(["name", "email"]);
  });

  it("failure: an unknown verification status fails open", () => {
    expect(getAccountGateSteps({ ...baseUser, accountStatus: { invalidFields: [] } })).toEqual([]);
  });
});

describe("accountGate — getCooldownSecondsLeft", () => {
  it("nominal: rounds the remaining delay up", () => {
    expect(getCooldownSecondsLeft(10_500, 0)).toBe(11);
  });

  it("edge: no cooldown before the first send or once elapsed", () => {
    expect(getCooldownSecondsLeft(null, 0)).toBe(0);
    expect(getCooldownSecondsLeft(1_000, 5_000)).toBe(0);
  });
});

describe("accountGate — getInvalidNameFields", () => {
  it("nominal: keeps form order whatever the API order", () => {
    expect(
      getInvalidNameFields({ ...baseUser, accountStatus: { invalidFields: ["lastName", "firstName"] } }),
    ).toEqual(["firstName", "lastName"]);
  });

  it("edge: no status means no field to correct", () => {
    expect(getInvalidNameFields(baseUser)).toEqual([]);
  });
});

describe("accountGate — buildNameCorrection", () => {
  it("nominal: sends only the corrected fields, cleaned", () => {
    expect(buildNameCorrection({ firstName: "Jean", lastName: "  Le   Goff " }, ["lastName"])).toEqual({
      lastName: "Le Goff",
    });
  });

  it("edge: converts the typographic apostrophe", () => {
    expect(buildNameCorrection({ lastName: "O’Neil" }, ["lastName"])).toEqual({ lastName: "O'Neil" });
  });

  it("failure: a missing value is sent empty so the API rejects it", () => {
    expect(buildNameCorrection({}, ["firstName"])).toEqual({ firstName: "" });
  });
});

describe("accountGate — isAccountGatePending", () => {
  it("nominal: holds while a step is pending, releases once the account is clear", () => {
    expect(isAccountGatePending({ ...baseUser, accountStatus: { invalidFields: [], emailVerified: false } }, null)).toBe(
      true,
    );
    expect(isAccountGatePending({ ...baseUser, accountStatus: { invalidFields: [], emailVerified: true } }, null)).toBe(
      false,
    );
  });

  it("edge: holds while the user is still loading", () => {
    expect(isAccountGatePending(null, null)).toBe(true);
  });

  it("failure: a failed user fetch does not hold the app", () => {
    expect(isAccountGatePending(null, "Network Error")).toBe(false);
  });
});

// @see FR-user-email-verification: Address shown once, editable in place
describe("accountGate — getEmailChangeErrorKey", () => {
  it("nominal: the API duplicate message maps to « already in use »", () => {
    expect(getEmailChangeErrorKey(new Error("This email address is already in use by another account"))).toBe(
      "emailAlreadyInUse",
    );
  });

  it("failure: any other error, or a non-Error value, maps to the generic message", () => {
    expect(getEmailChangeErrorKey(new Error("Network Error"))).toBe("errorMessage");
    expect(getEmailChangeErrorKey("boom")).toBe("errorMessage");
    expect(getEmailChangeErrorKey(undefined)).toBe("errorMessage");
  });
});

// @see FR-user-email-verification: Existing users on next login
describe("accountGate — isRecentVerificationSend", () => {
  const now = Date.parse("2026-12-01T12:00:00Z");

  it("nominal: a mail sent minutes ago is presented as sent", () => {
    expect(isRecentVerificationSend("2026-12-01T11:50:00Z", now)).toBe(true);
  });

  it("edge: a send older than an hour, or none, is not", () => {
    expect(isRecentVerificationSend("2026-12-01T10:59:59Z", now)).toBe(false);
    expect(isRecentVerificationSend(null, now)).toBe(false);
  });

  it("failure: an unreadable or future date is not", () => {
    expect(isRecentVerificationSend("not a date", now)).toBe(false);
    expect(isRecentVerificationSend("2026-12-02T00:00:00Z", now)).toBe(false);
  });
});

// @see FR-user-email-verification: Address shown once, editable in place
describe("accountGate — isSameEmail", () => {
  it("nominal: a different address is a change", () => {
    expect(isSameEmail("new@example.com", "old@example.com")).toBe(false);
  });

  it("edge: case and surrounding spaces do not make a change", () => {
    expect(isSameEmail("  Player@Example.com ", "player@example.com")).toBe(true);
  });

  it("failure: a missing current address never matches a typed one", () => {
    expect(isSameEmail("player@example.com", undefined)).toBe(false);
  });
});
