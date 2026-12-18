"use client";

import { useEffect } from "react";
import { applyInputModality, modalityFromKey } from "@/lib/inputModality";

/** Tracks the last input modality on `<html>` (see `lib/inputModality.ts`). Capture phase: runs before handlers that move focus. */
export default function InputModalitySync() {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const modality = modalityFromKey(event.key);
      if (modality) applyInputModality(modality);
    };
    const onPointerDown = () => applyInputModality("pointer");

    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("pointerdown", onPointerDown, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("pointerdown", onPointerDown, true);
    };
  }, []);

  return null;
}
