"use client";

import { useCallback, useEffect, useState } from "react";
import type { BuilderPhoto } from "@/lib/characterBuilder/builderPhoto";

/**
 * A picked photo with its local preview URL, released when the photo is replaced, removed or the view is left.
 * Shared by the builder `avatar` field and the creation form that receives it.
 * @see FR-ruleset-character-builder — Web builder UI (Fields: avatar, End of the builder: Photo)
 */
export function useBuilderPhotoState() {
  const [photo, setPhoto] = useState<BuilderPhoto | null>(null);
  const setPhotoFile = useCallback((file: File | null) => {
    setPhoto(file ? { file, previewUrl: URL.createObjectURL(file) } : null);
  }, []);
  useEffect(() => {
    if (!photo) return;
    return () => URL.revokeObjectURL(photo.previewUrl);
  }, [photo]);
  return { photo, setPhotoFile };
}
