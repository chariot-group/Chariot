import { createSocialImage } from "@/lib/public/social-image";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";
export const alt = "Chariot, D&D 5e character sheet and game master tool";

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  return createSocialImage(locale, size);
}
