"use client";

import { useEffect, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ExternalDashboardLink } from "@/components/ExternalDashboardLink";
import { getKeycloakUserUrl } from "@/lib/external-links";
import { EmailVerifiedBadge, NewsletterBadge, OptionalDate } from "@/components/users/UserBadges";
import { formatDate, formatDateTime } from "@/lib/utils";
import {
  fetchUserDetail,
  LOCALE_LABELS,
  NEWSLETTER_REASON_LABELS,
  type DirectoryUser,
  type DirectoryUserDetail,
} from "@/services";

type UserDetailPanelProps = {
  /** Row the panel was opened from: shown at once while the detail loads. */
  user: DirectoryUser | null;
  onOpenChange: (open: boolean) => void;
};

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm text-card-foreground break-words">{children}</dd>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3 border-t border-border pt-4">
      <h3 className="text-sm font-semibold text-card-foreground">{title}</h3>
      {children}
    </section>
  );
}

/**
 * Read-only side panel of one user (focus trap, Escape closes, focus returns to the row).
 * @see FR-admin-user-directory: Detail panel
 */
export function UserDetailPanel({ user, onOpenChange }: UserDetailPanelProps) {
  const [result, setResult] = useState<{
    keycloakId: string;
    detail: DirectoryUserDetail | null;
    error: string | null;
  } | null>(null);
  const keycloakId = user?.keycloakId;

  useEffect(() => {
    if (!keycloakId) return;
    let cancelled = false;
    fetchUserDetail(keycloakId)
      .then((data) => {
        if (!cancelled) setResult({ keycloakId, detail: data, error: null });
      })
      .catch(() => {
        if (!cancelled)
          setResult({ keycloakId, detail: null, error: "Impossible de charger le détail de l'utilisateur." });
      });
    return () => {
      cancelled = true;
    };
  }, [keycloakId]);

  // Only the answer for the user currently shown counts (no flash of the previous user).
  const current = result && result.keycloakId === keycloakId ? result : null;
  const detail = current?.detail ?? null;
  const error = current?.error ?? null;

  const shown: DirectoryUser | null = detail ?? user;

  return (
    <DialogPrimitive.Root
      open={user !== null}
      onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/70 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          aria-busy={user !== null && !detail && !error}
          className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-border bg-card shadow-xl data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right">
          {shown && (
            <>
              <div className="flex items-start justify-between gap-4 border-b border-border p-5">
                <div className="min-w-0 space-y-1">
                  <DialogPrimitive.Title className="truncate text-lg font-semibold text-card-foreground">
                    {shown.displayName}
                  </DialogPrimitive.Title>
                  <DialogPrimitive.Description className="truncate text-sm text-muted-foreground">
                    {shown.email ?? "Pas d'e-mail"} · @{shown.username}
                  </DialogPrimitive.Description>
                </div>
                <DialogPrimitive.Close className="cursor-pointer rounded-sm p-1 opacity-70 transition-opacity hover:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <X
                    className="h-4 w-4 text-card-foreground"
                    aria-hidden="true"
                  />
                  <span className="sr-only">Fermer le détail</span>
                </DialogPrimitive.Close>
              </div>

              <div className="flex-1 space-y-4 overflow-y-auto p-5">
                <div className="flex flex-wrap gap-2">
                  <EmailVerifiedBadge verified={shown.emailVerified} />
                  <NewsletterBadge optIn={shown.newsletterOptIn} />
                  {!shown.hasAccount && <Badge variant="outline">Jamais connecté à Chariot</Badge>}
                </div>

                <dl className="grid grid-cols-2 gap-3">
                  <Field label="Prénom">{shown.firstName ?? "—"}</Field>
                  <Field label="Nom">{shown.lastName ?? "—"}</Field>
                  <Field label="Inscription">
                    <OptionalDate value={shown.registeredAt} />
                  </Field>
                  <Field label="Dernière connexion">
                    <OptionalDate value={shown.lastLoginAt} />
                  </Field>
                  <Field label="Dernière activité">
                    <OptionalDate value={shown.lastSeenAt} />
                  </Field>
                  <Field label="Langue">{shown.locale ? (LOCALE_LABELS[shown.locale] ?? shown.locale) : "—"}</Field>
                  <div className="col-span-2">
                    <Field label="ID Keycloak">
                      <ExternalDashboardLink
                        href={getKeycloakUserUrl(shown.keycloakId)}
                        label={`Utilisateur Keycloak ${shown.keycloakId}`}>
                        <code className="break-all text-xs text-muted-foreground hover:underline">
                          {shown.keycloakId}
                        </code>
                      </ExternalDashboardLink>
                    </Field>
                  </div>
                </dl>

                {error && (
                  <p
                    role="alert"
                    className="text-sm text-destructive">
                    {error}
                  </p>
                )}
                {!detail && !error && (
                  <p
                    role="status"
                    className="text-sm text-muted-foreground">
                    Chargement du détail…
                  </p>
                )}

                {detail && (
                  <>
                    <Section title="Préférences">
                      <dl className="grid grid-cols-2 gap-3">
                        <Field label="Unités">
                          {detail.preferredMeasurementUnit === "imperial"
                            ? "Impériales"
                            : detail.preferredMeasurementUnit === "metric"
                              ? "Métriques"
                              : "—"}
                          {detail.showBothUnits ? " (les deux affichées)" : ""}
                        </Field>
                      </dl>
                    </Section>

                    <Section title="Newsletter">
                      <dl className="grid grid-cols-2 gap-3">
                        <Field label="Statut">{detail.newsletterOptIn ? "Inscrit" : "Non inscrit"}</Field>
                        <Field label="Dernier changement">
                          {detail.newsletterConsentAt ? formatDateTime(detail.newsletterConsentAt) : "—"}
                        </Field>
                      </dl>
                      {detail.newsletterFeedback.length > 0 && (
                        <div className="space-y-2">
                          <p className="text-xs text-muted-foreground">Désinscriptions</p>
                          <ul className="space-y-2">
                            {detail.newsletterFeedback.map((f, i) => (
                              <li
                                key={`${f.date}-${i}`}
                                className="rounded-md border border-border p-3 text-sm">
                                <p className="text-xs text-muted-foreground">{f.date ? formatDateTime(f.date) : "—"}</p>
                                <p className="text-card-foreground">
                                  {f.reasons.length > 0
                                    ? f.reasons.map((r) => NEWSLETTER_REASON_LABELS[r] ?? r).join(", ")
                                    : "Aucune raison donnée"}
                                </p>
                                {f.comment && <p className="mt-1 italic text-muted-foreground">« {f.comment} »</p>}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </Section>

                    <Section title="Roues">
                      {detail.balance === null ? (
                        <p className="text-sm text-muted-foreground">Pas encore de compte Chariot.</p>
                      ) : (
                        <>
                          <dl>
                            <Field label="Solde">{detail.balance.toLocaleString("fr-FR")}</Field>
                          </dl>
                          {detail.history.length === 0 ? (
                            <p className="text-sm text-muted-foreground">Aucune transaction.</p>
                          ) : (
                            <table className="w-full text-sm">
                              <caption className="sr-only">Historique des transactions de roues</caption>
                              <thead>
                                <tr className="text-left text-xs text-muted-foreground">
                                  <th
                                    scope="col"
                                    className="py-1 font-medium">
                                    Date
                                  </th>
                                  <th
                                    scope="col"
                                    className="py-1 font-medium">
                                    Motif
                                  </th>
                                  <th
                                    scope="col"
                                    className="py-1 text-right font-medium">
                                    Roues
                                  </th>
                                </tr>
                              </thead>
                              <tbody>
                                {detail.history.map((h, i) => (
                                  <tr
                                    key={`${h.date}-${i}`}
                                    className="border-t border-border">
                                    <td className="py-1.5 whitespace-nowrap text-muted-foreground">
                                      {formatDate(h.date)}
                                    </td>
                                    <td className="py-1.5 text-card-foreground">{h.campaignName}</td>
                                    <td className="py-1.5 text-right font-medium text-card-foreground">
                                      {h.value > 0 ? `+${h.value}` : h.value}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          )}
                        </>
                      )}
                    </Section>
                  </>
                )}
              </div>
            </>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
