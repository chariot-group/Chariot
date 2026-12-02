import type { UpdateUserDto, User } from "@/types/user";

/** Values of the profile edit form. */
export type ProfileFormData = {
  firstName: string;
  lastName: string;
  email: string;
  /** Newsletter consent, saved with the form (FR-profile-gdpr: Newsletter consent). */
  newsletterOptIn: boolean;
};

/** Form values for a loaded user; a user without consent reads as not subscribed. */
export function toProfileFormValues(user: User | null | undefined): ProfileFormData {
  return {
    firstName: user?.firstName || "",
    lastName: user?.lastName || "",
    email: user?.email || "",
    newsletterOptIn: user?.newsletterOptIn === true,
  };
}

/** Payload of `PUT /user/me` for the profile form: identity fields and the newsletter choice. */
export function buildProfileUpdate(data: ProfileFormData): UpdateUserDto {
  return {
    firstName: data.firstName,
    lastName: data.lastName,
    email: data.email,
    newsletterOptIn: data.newsletterOptIn,
  };
}
