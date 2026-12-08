import { isAcceptedMediaAvatarFile, MEDIA_AVATAR_MAX_UPLOAD_BYTES } from "@/utils/media.utils";

/**
 * Character photo picked in the builder (`avatar` field). The character does not exist yet, so the file stays in the
 * browser memory (never in the session storage: a reload drops it) and is handed to the Player creation form, which
 * uploads it once the character is created.
 *
 * @see FR-ruleset-character-builder — Web builder UI (Fields: avatar, End of the builder: Photo)
 * @see FR-media-avatars — accepted formats and maximum size
 */

export type BuilderPhoto = { file: File; previewUrl: string };

/** Entity id of the builder photo preview and requirements hint: the character does not exist yet. */
export const BUILDER_PHOTO_ENTITY = "builder-photo";

export type BuilderPhotoError = "invalidType" | "tooLarge";

/** Why a picked file is refused (same formats and size as the sheet upload), `null` when it is accepted. */
export function builderPhotoError(file: Pick<File, "name" | "type" | "size">): BuilderPhotoError | null {
  if (!isAcceptedMediaAvatarFile(file)) return "invalidType";
  if (file.size > MEDIA_AVATAR_MAX_UPLOAD_BYTES) return "tooLarge";
  return null;
}

/** Photo handed from the builder « Continue » to the creation form (client-side navigation keeps the module). */
let handedOff: File | null = null;

export function handOffBuilderPhoto(file: File | null) {
  handedOff = file;
}

/** The handed-off photo, once: reading it forgets it (a later creation never reuses it). */
export function takeBuilderPhoto(): File | null {
  const file = handedOff;
  handedOff = null;
  return file;
}
