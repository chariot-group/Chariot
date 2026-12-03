/**
 * Service-to-service routes (FR-security-internal-routes): they carry an `internal` path segment,
 * are protected by the inter-service secret header, and must never be reachable through the gateway.
 */
export const INTERNAL_SECRET_HEADER = "x-internal-service-secret";

const INTERNAL_SEGMENT = "internal";

function decodeSegment(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

/**
 * True when the path part of `url` (query string and fragment ignored) contains a segment
 * equal to `internal`, compared case-insensitively after percent-decoding.
 */
export function hasInternalSegment(url: string): boolean {
  const path = url.split(/[?#]/, 1)[0] ?? "";
  return path.split("/").some((segment) => decodeSegment(segment).trim().toLowerCase() === INTERNAL_SEGMENT);
}
