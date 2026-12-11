/**
 * Public site of Chariot, open without an account (PDF footer, leaving the guest builder).
 * @see FR-character-sheet-pdf-export, FR-character-builder-guest
 */
export const PUBLIC_SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://chariot.tools").replace(/\/+$/, "");

/** Public home page of a locale, on the same domain as the app (FR-public-site — Domain and routes). */
export const publicHomePath = (locale: string) => `/${locale}`;

/** Contact address of the public pages; the build sets it, this default avoids a `mailto:undefined` link. */
export const contactEmail = process.env.NEXT_PUBLIC_RECEIVER_EMAIL || "contact@chariot.tools";
