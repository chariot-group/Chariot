// Generated route: the page logic lives in the shared component (FR-public-site — SEO pages).
import { BuilderLandingPage, builderLandingMetadata } from "@/components/public/pages/BuilderLandingPage";

const FOLDER = "creare-scheda-personaggio-dnd-5e";
type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params) {
  return builderLandingMetadata(FOLDER, (await params).locale);
}

export default async function Page({ params }: Params) {
  return (
    <BuilderLandingPage
      folderSlug={FOLDER}
      locale={(await params).locale}
    />
  );
}
