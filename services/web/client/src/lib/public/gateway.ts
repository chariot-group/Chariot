/**
 * Server-side reads of the public pages through the gateway (internal address in deployed environments, the public
 * one otherwise). @see FR-public-site — SEO pages
 */
function gatewayBase(): string | null {
  const internal = process.env.GATEWAY_INTERNAL_URL?.replace(/\/+$/, "");
  if (internal) return internal;
  const publicUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "");
  return publicUrl && /^https?:\/\//.test(publicUrl) ? publicUrl : null;
}

/** `{gateway}/api{path}` (same prefix rule as the app API client: `/api` unless the address already ends with it). */
export function publicApiUrl(path: string): string {
  const base = gatewayBase();
  if (!base) throw new Error("No gateway URL for the public pages (GATEWAY_INTERNAL_URL or NEXT_PUBLIC_API_URL).");
  const apiBase = base.endsWith("/api") ? base : `${base}/api`;
  return `${apiBase}${path}`;
}
