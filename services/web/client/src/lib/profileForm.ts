import type { UpdateUserDto, User } from "@/types/user";

/** Values of the profile edit form. */
export type ProfileFormData = {
  firstName: string;
  lastName: string;
  email: string;
};

/**
 * Form values for a loaded user. The newsletter consent is not part of the form: it has its own
 * switch on the profile card (FR-profile-gdpr: Newsletter consent).
 */
export function toProfileFormValues(user: User | null | undefined): ProfileFormData {
  return {
    firstName: user?.firstName || "",
    lastName: user?.lastName || "",
    email: user?.email || "",
  };
}

/** Payload of `PUT /user/me` for the profile form: identity fields only. */
export function buildProfileUpdate(data: ProfileFormData): UpdateUserDto {
  return {
    firstName: data.firstName,
    lastName: data.lastName,
    email: data.email,
  };
}
