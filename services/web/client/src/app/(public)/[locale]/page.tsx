import type { Metadata } from "next";
import HomePageClient from "@/components/public/home/HomePageClient";
import { LatestReleaseSection } from "@/components/public/home/LatestReleaseSection";
import { locales, type Locale } from "@/i18n/request";
import { getHomepageMetadata, getHomepageStructuredData } from "@/lib/public/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return getHomepageMetadata(locale);
}

export default async function Home({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const structuredData = getHomepageStructuredData(locale);

  return (
    <>
      {structuredData.map((schema, index) => (
        <script
          key={`structured-data-${index}`}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      ))}
      <HomePageClient
        whatsNew={<LatestReleaseSection locale={(locales as readonly string[]).includes(locale) ? (locale as Locale) : "fr"} />}
      />
    </>
  );
}
