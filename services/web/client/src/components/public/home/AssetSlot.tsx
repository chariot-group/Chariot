"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import type { ShowcaseAccent } from "@/constants/public/showcase-assets";

const ACCENT_BORDER: Record<ShowcaseAccent, string> = {
  green: "border-green",
  red: "border-red",
  blue: "border-blue",
  pink: "border-pink",
  yellow: "border-yellow",
};

type AssetSlotProps = {
  src: string;
  alt: string;
  accent?: ShowcaseAccent;
  priority?: boolean;
  className?: string;
  aspect?: "hero" | "showcase";
  variant?: "framed" | "bare";
  width?: number;
  height?: number;
};

type HeroVideoSlotProps = {
  poster: string;
  posterAlt: string;
  videoMp4?: string;
  videoWebm?: string;
  className?: string;
};

export function AssetSlot({
  src,
  alt,
  accent,
  priority = false,
  className,
  aspect = "showcase",
  variant = "framed",
  width,
  height,
}: AssetSlotProps) {
  if (variant === "bare" && width && height) {
    return (
      // Native img: static WebP served as-is, no Next.js image pipeline.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={alt}
        width={width}
        height={height}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        className={cn(
          "h-auto w-full max-w-none rounded-[12px] shadow-lg shadow-black/25",
          accent && `border-2 ${ACCENT_BORDER[accent]}`,
          className,
        )}
      />
    );
  }

  const aspectClass = aspect === "hero" ? "aspect-[16/10]" : "aspect-[16/10] lg:aspect-[5/3]";

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-[20px] bg-gray-middle-light shadow-xl shadow-black/40",
        accent && `border-2 ${ACCENT_BORDER[accent]}`,
        aspectClass,
        className,
      )}>
      <Image
        src={src}
        alt={alt}
        fill
        priority={priority}
        className="object-cover object-top"
        sizes={aspect === "hero" ? "(max-width: 1024px) 100vw, 900px" : "(max-width: 1024px) 100vw, 640px"}
      />
    </div>
  );
}

export function HeroVideoSlot({ poster, posterAlt, videoMp4, videoWebm, className }: HeroVideoSlotProps) {
  const [hasVideo, setHasVideo] = useState(false);

  useEffect(() => {
    if (!videoWebm && !videoMp4) return;

    const probe = document.createElement("video");
    const source = videoWebm || videoMp4;
    if (!source) return;

    probe.addEventListener("loadeddata", () => setHasVideo(true));
    probe.addEventListener("error", () => setHasVideo(false));
    probe.src = source;
    probe.load();

    return () => {
      probe.removeAttribute("src");
      probe.load();
    };
  }, [videoMp4, videoWebm]);

  if (hasVideo && (videoWebm || videoMp4)) {
    return (
      <div
        className={cn(
          "relative overflow-hidden rounded-[24px] border-2 border-purple bg-gray-middle-light shadow-2xl shadow-black/50 aspect-[16/10]",
          className,
        )}>
        <video
          className="h-full w-full object-cover object-top"
          autoPlay
          muted
          loop
          playsInline
          poster={poster}
          aria-label={posterAlt}>
          {videoWebm && (
            <source
              src={videoWebm}
              type="video/webm"
            />
          )}
          {videoMp4 && (
            <source
              src={videoMp4}
              type="video/mp4"
            />
          )}
        </video>
      </div>
    );
  }

  return (
    <AssetSlot
      src={poster}
      alt={posterAlt}
      priority
      aspect="hero"
      className={className}
    />
  );
}
