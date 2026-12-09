"use client";

import { createContext, useContext } from "react";
import type { BuilderPhoto } from "@/lib/characterBuilder/builderPhoto";

/**
 * Photo of the character being built, shared by the `avatar` field and the summary.
 * @see FR-ruleset-character-builder — Web builder UI (Fields: avatar)
 */
export type BuilderPhotoState = {
  photo: BuilderPhoto | null;
  /** Keeps the picked file (`null` removes the photo). */
  setPhotoFile: (file: File | null) => void;
  /** No account: the photo cannot be uploaded, the field shows a note instead (FR-character-builder-guest). */
  disabled?: boolean;
};

export const BuilderPhotoContext = createContext<BuilderPhotoState>({ photo: null, setPhotoFile: () => {} });

export const useBuilderPhoto = () => useContext(BuilderPhotoContext);
