// Generated route: social card titled with the page's own title (FR-public-site — SEO pages).
import { generateMetadata } from "@/app/(public)/[locale]/creare-scheda-personaggio-dnd-5e/page";
import { createPageSocialImage } from "@/lib/public/social-image";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Chariot";

export default async function OpenGraphImage({ params }: { params: Promise<{ locale: string }> }) {
  return createPageSocialImage(generateMetadata({ params }), (await params).locale, size);
}
