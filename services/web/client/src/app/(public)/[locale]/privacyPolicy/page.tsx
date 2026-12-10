import { Legals } from "@/components/public/Legals";
import type { Metadata, ResolvingMetadata } from "next";
import {
  getLegalMetadata,
  getLegalPageTitle,
  getLegalStructuredData,
} from "@/lib/public/seo";

export async function generateMetadata(
  { params }: { params: Promise<{ locale: string }> },
  parent: ResolvingMetadata,
): Promise<Metadata> {
  const { locale } = await params;
  return getLegalMetadata(locale, "privacyPolicy", "/privacyPolicy", await parent);
}

export default async function privacyPolicy({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const structuredData = getLegalStructuredData(
    locale,
    "privacyPolicy",
    "/privacyPolicy",
  );

  return (
    <>
      {structuredData.map((schema, index) => (
        <script
          key={`structured-data-${index}`}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      ))}
      <main id="main-content" className="flex flex-col items-center">
        <h1 className="container px-6 w-full mx-auto mt-25 text-3xl font-bold">
          {getLegalPageTitle(locale, "privacyPolicy")}
        </h1>
        <Legals name="privacyPolicy" />
      </main>
    </>
  );
}
