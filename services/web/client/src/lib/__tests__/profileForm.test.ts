import { describe, expect, it } from "vitest";
import { buildProfileUpdate, toProfileFormValues } from "@/lib/profileForm";
import type { User } from "@/types/user";

// @see FR-profile-gdpr: Newsletter consent (no longer part of the profile form)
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
  it("nominal: the form starts from the identity fields and sends only them", () => {
    const values = toProfileFormValues(user);

    expect(values).toEqual({ firstName: "Jean", lastName: "Dupont", email: "player@example.com" });
    expect(buildProfileUpdate(values)).toEqual({ firstName: "Jean", lastName: "Dupont", email: "player@example.com" });
  });

  it("edge: the newsletter consent never travels with the profile form", () => {
    expect(buildProfileUpdate(toProfileFormValues(user))).not.toHaveProperty("newsletterOptIn");
  });

  it("failure: no loaded user gives empty fields and no consent", () => {
    expect(toProfileFormValues(null)).toEqual({ firstName: "", lastName: "", email: "" });
  });
});
