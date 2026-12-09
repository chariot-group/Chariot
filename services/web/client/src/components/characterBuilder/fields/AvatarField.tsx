"use client";

import { useRef, useState } from "react";
import { AlertCircle, ImageOff, ImagePlus, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { MediaAvatar } from "@/components/media/MediaAvatar";
import { MediaAvatarRequirementsHint } from "@/components/media/MediaAvatarUpload";
import { BuilderCard } from "@/components/characterBuilder/BuilderCard";
import { useBuilderPhoto } from "@/components/characterBuilder/BuilderPhotoContext";
import type { BuilderFieldProps } from "@/components/characterBuilder/builderFieldTypes";
import { BUILDER_PHOTO_ENTITY, builderPhotoError, type BuilderPhotoError } from "@/lib/characterBuilder/builderPhoto";
import { MEDIA_AVATAR_ACCEPT_MIME, MEDIA_AVATAR_MAX_UPLOAD_MB } from "@/utils/media.utils";

/**
 * `avatar`: optional character photo, picked here so the player learns it exists and does not have to edit the sheet
 * after creation. Nothing is uploaded: the file stays in the browser (local preview) until the creation form saves
 * the character. A refused file is a field error; the previous photo is kept. Never blocks « Next ».
 * @see FR-ruleset-character-builder — Web builder UI (Fields: avatar), FR-media-avatars
 */
export function AvatarField({ field, domId, embedded }: BuilderFieldProps) {
  const t = useTranslations("characterBuilder.photo");
  const tMedia = useTranslations("mediaAvatar");
  const { photo, setPhotoFile, disabled } = useBuilderPhoto();
  const inputRef = useRef<HTMLInputElement>(null);
  const chooseRef = useRef<HTMLButtonElement>(null);
  const [error, setError] = useState<BuilderPhotoError | null>(null);

  const labelId = `${domId}-label`;
  const errorId = `${domId}-messages`;
  const hintId = `avatar-requirements-character-${BUILDER_PHOTO_ENTITY}`;
  const describedBy = [field.help ? `${domId}-help` : null, hintId, error ? errorId : null].filter(Boolean).join(" ");

  const pick = (file: File | undefined) => {
    if (inputRef.current) inputRef.current.value = "";
    if (!file) return;
    const refused = builderPhotoError(file);
    setError(refused);
    if (!refused) setPhotoFile(file);
  };

  const remove = () => {
    setError(null);
    setPhotoFile(null);
    // The remove button disappears: focus goes back to the choose button.
    chooseRef.current?.focus();
  };

  // Without an account the photo is disabled: a note replaces the avatar block (FR-character-builder-guest).
  const body = disabled ? (
    <div
      role="group"
      aria-labelledby={labelId}
      className="flex min-w-0 flex-col gap-2">
      <span
        id={labelId}
        className={embedded ? "text-sm font-medium text-white" : "sr-only"}>
        {field.label}
      </span>
      <p className="flex items-start gap-2 text-sm text-muted-foreground">
        <ImageOff
          className="mt-0.5 size-4 shrink-0"
          aria-hidden="true"
        />
        <span>{t("guestDisabled")}</span>
      </p>
    </div>
  ) : (
    <div
      role="group"
      aria-labelledby={labelId}
      className="flex min-w-0 flex-col gap-2">
      <span
        id={labelId}
        className={embedded ? "text-sm font-medium text-white" : "sr-only"}>
        {field.label}
      </span>
      <div className="flex min-w-0 flex-wrap items-start gap-3">
        <MediaAvatar
          scope="character"
          entityId={BUILDER_PHOTO_ENTITY}
          size="sheet"
          enabled={false}
          overrideSrc={photo?.previewUrl ?? null}
          alt={photo ? t("preview") : t("none")}
          priority
        />
        <div className="flex min-w-0 flex-col items-start gap-2">
          <input
            ref={inputRef}
            id={domId}
            type="file"
            accept={MEDIA_AVATAR_ACCEPT_MIME}
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(event) => pick(event.target.files?.[0])}
          />
          <Button
            ref={chooseRef}
            type="button"
            variant="secondary"
            size="sm"
            aria-describedby={describedBy}
            aria-invalid={error ? true : undefined}
            onClick={() => inputRef.current?.click()}>
            <ImagePlus aria-hidden="true" />
            {photo ? t("change") : t("choose")}
          </Button>
          {photo ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={remove}>
              <Trash2 aria-hidden="true" />
              {t("remove")}
            </Button>
          ) : null}
          <MediaAvatarRequirementsHint
            scope="character"
            entityId={BUILDER_PHOTO_ENTITY}
          />
        </div>
      </div>
      {field.help ? (
        <p
          id={`${domId}-help`}
          className="text-xs text-muted-foreground sm:text-sm">
          {field.help}
        </p>
      ) : null}
      {error ? (
        <p
          id={errorId}
          role="alert"
          className="flex items-start gap-2 text-sm text-destructive">
          <AlertCircle
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <span>
            {error === "tooLarge" ? tMedia("tooLarge", { maxMb: MEDIA_AVATAR_MAX_UPLOAD_MB }) : tMedia("invalidType")}
          </span>
        </p>
      ) : null}
    </div>
  );

  if (embedded) return body;
  return (
    <BuilderCard
      headingId={`${domId}-card`}
      title={field.label}>
      {body}
    </BuilderCard>
  );
}
