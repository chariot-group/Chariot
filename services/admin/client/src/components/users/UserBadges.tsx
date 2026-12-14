import { BadgeCheck, CircleAlert, Mail } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";

/** Status is carried by text and icon, never by color alone (FR-admin-user-directory). */
export function EmailVerifiedBadge({ verified }: { verified: boolean }) {
  return verified ? (
    <Badge
      variant="success"
      className="gap-1 whitespace-nowrap">
      <BadgeCheck
        className="h-3 w-3"
        aria-hidden="true"
      />
      Vérifié
    </Badge>
  ) : (
    <Badge
      variant="warning"
      className="gap-1 whitespace-nowrap">
      <CircleAlert
        className="h-3 w-3"
        aria-hidden="true"
      />
      Non vérifié
    </Badge>
  );
}

export function NewsletterBadge({ optIn }: { optIn: boolean }) {
  return optIn ? (
    <Badge
      variant="secondary"
      className="gap-1 whitespace-nowrap">
      <Mail
        className="h-3 w-3"
        aria-hidden="true"
      />
      Inscrit
    </Badge>
  ) : (
    <span className="text-xs text-muted-foreground">
      <span aria-hidden="true">—</span>
      <span className="sr-only">Non inscrit</span>
    </span>
  );
}

/** A date, or « — » with « Pas encore mesuré » for screen readers and on hover. */
export function OptionalDate({ value }: { value: string | null }) {
  if (value) return <>{formatDateTime(value)}</>;
  return (
    <span
      className="text-muted-foreground"
      title="Pas encore mesuré">
      <span aria-hidden="true">—</span>
      <span className="sr-only">Pas encore mesuré</span>
    </span>
  );
}
