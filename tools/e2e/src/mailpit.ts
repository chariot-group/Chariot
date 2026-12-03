import { env } from "@/env";

/**
 * Lecture des mails de dev dans Mailpit (FR-user-email-verification).
 * Disponible seulement quand `MAILPIT_URL` est défini : les scénarios concernés sont ignorés sinon.
 */
export const hasMailpit = (): boolean => !!env.mailpitUrl;

type Summary = { ID: string; Subject: string; Created: string };
export type MailMessage = { ID: string; Subject: string; HTML: string; Text: string };

async function search(to: string): Promise<Summary[]> {
  const response = await fetch(`${env.mailpitUrl}/api/v1/search?query=${encodeURIComponent(`to:"${to}"`)}`);
  if (!response.ok) throw new Error(`Recherche Mailpit impossible (HTTP ${response.status})`);
  return ((await response.json()) as { messages: Summary[] }).messages;
}

/** Attend le dernier mail reçu par `to` (polling, 30 s max). */
export async function waitForMail(to: string, timeoutMs = 30_000): Promise<MailMessage> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const [latest] = await search(to);
    if (latest) {
      const response = await fetch(`${env.mailpitUrl}/api/v1/message/${latest.ID}`);
      if (response.ok) return (await response.json()) as MailMessage;
    }
    await new Promise((resolve) => setTimeout(resolve, 1_000));
  }
  throw new Error(`Aucun mail reçu par ${to} en ${timeoutMs / 1000} s`);
}

/** Lien du bouton principal (premier lien vers Keycloak). */
export function extractActionLink(message: MailMessage): string {
  const match = message.HTML.match(/href="([^"]*\/login-actions\/action-token[^"]*)"/);
  if (!match) throw new Error(`Lien de validation introuvable dans « ${message.Subject} »`);
  return match[1].replace(/&amp;/g, "&");
}

/** Supprime les mails d'un destinataire de test (nettoyage, best effort). */
export async function deleteMailsTo(to: string): Promise<void> {
  if (!hasMailpit()) return;
  const ids = (await search(to).catch(() => [])).map((m) => m.ID);
  if (ids.length === 0) return;
  await fetch(`${env.mailpitUrl}/api/v1/messages`, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ IDs: ids }),
  }).catch(() => undefined);
}
