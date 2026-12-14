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
  return getLegalMetadata(locale, "legalNotice", "/legalNotice", await parent);
}

export default async function legalNotice({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const structuredData = getLegalStructuredData(
    locale,
    "legalNotice",
    "/legalNotice",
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
          {getLegalPageTitle(locale, "legalNotice")}
        </h1>
        <Legals name="legalNotice" />
      </main>
    </>
  );
}
