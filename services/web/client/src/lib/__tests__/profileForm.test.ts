import { describe, expect, it } from "vitest";
import { buildProfileUpdate, toProfileFormValues } from "@/lib/profileForm";
import type { User } from "@/types/user";

// @see FR-profile-gdpr: Newsletter consent (choice edited with the profile form)
const user: User = {
  keycloakId: "abc-123",
  email: "player@example.com",
  username: "adventurer",
  firstName: "Jean",
  lastName: "Dupont",
  balance: 0,
  history: [],
  newsletterOptIn: true,
};

describe("profileForm", () => {
  it("nominal: the form starts from the stored choice and sends it with the identity fields", () => {
    const values = toProfileFormValues(user);

    expect(values).toEqual({
      firstName: "Jean",
      lastName: "Dupont",
      email: "player@example.com",
      newsletterOptIn: true,
    });
    expect(buildProfileUpdate({ ...values, newsletterOptIn: false })).toEqual({
      firstName: "Jean",
      lastName: "Dupont",
      email: "player@example.com",
      newsletterOptIn: false,
    });
  });

  it("edge: an existing user without the field starts unsubscribed", () => {
    expect(toProfileFormValues({ ...user, newsletterOptIn: undefined }).newsletterOptIn).toBe(false);
  });

  it("failure: no loaded user gives empty fields and no consent", () => {
    expect(toProfileFormValues(null)).toEqual({ firstName: "", lastName: "", email: "", newsletterOptIn: false });
  });
});
