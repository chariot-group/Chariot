"use client";

import { ScrollText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { posthog } from "@/lib/public/posthog";

/**
 * Link to the character builder, optionally pre-selected (FR-ruleset-character-builder — Pre-selection by URL).
 * @see FR-public-site — SEO pages
 */
export function BuilderCta({ href, label, location }: { href: string; label: string; location: string }) {
  return (
    <Button
      asChild
      variant="primary"
      size="lg"
      className="self-start">
      <a
        href={href}
        onClick={() => posthog.capture("builder_cta_clicked", { location })}>
        <ScrollText aria-hidden="true" />
        {label}
      </a>
    </Button>
  );
}
