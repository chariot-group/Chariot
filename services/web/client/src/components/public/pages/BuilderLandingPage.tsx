import Image from "next/image";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { Locale } from "@/i18n/request";
import { BuilderCta } from "@/components/public/BuilderCta";
import { PublicArticle, PublicSection } from "@/components/public/PublicArticle";
import { publicCardClass } from "@/components/public/PublicCard";
import { cn } from "@/lib/utils";
import { PublicFaq } from "@/components/public/PublicFaq";
import { StructuredData } from "@/components/public/StructuredData";
import { BUILDER_LANDING } from "@/content/public/builderLanding";
import { PUBLIC_COMMON } from "@/content/public/common";
import { builderHref } from "@/lib/public/authLinks";
import { isSectionLocale, sectionAlternates, sectionPath } from "@/lib/public/publicRoutes";
import { breadcrumbSchema, builderAppSchema, faqSchema, getPageMetadata, howToSchema } from "@/lib/public/seo";
import { SHOWCASE_ASSETS } from "@/constants/public/showcase-assets";

/**
 * Builder landing page of one locale (`/fr/creer-fiche-personnage-dnd-5e`, …): the indexed entry of the builder.
 * @see FR-public-site — SEO pages (Builder landing pages)
 */
export function builderLandingMetadata(folderSlug: string, locale: string): Metadata {
  if (!isSectionLocale("builder", folderSlug, locale)) return {};
  const content = BUILDER_LANDING[locale];
  return getPageMetadata({
    locale,
    path: sectionPath("builder", locale),
    title: content.metaTitle,
    description: content.metaDescription,
    languages: sectionAlternates("builder"),
  });
}

export function BuilderLandingPage({ folderSlug, locale }: { folderSlug: string; locale: string }) {
  if (!isSectionLocale("builder", folderSlug, locale)) notFound();
  const content = BUILDER_LANDING[locale as Locale];
  const common = PUBLIC_COMMON[locale as Locale];
  const path = sectionPath("builder", locale as Locale);
  const href = builderHref(locale as Locale);

  return (
    <>
      <StructuredData
        schemas={[
          builderAppSchema(locale, path, content.title, content.metaDescription),
          howToSchema(locale, path, content.stepsTitle, content.steps),
          faqSchema(locale, path, content.faq),
          breadcrumbSchema(locale, [[common.builder, path]]),
        ]}
      />
      <PublicArticle
        breadcrumbLabel={common.breadcrumbLabel}
        breadcrumb={[{ name: common.home, href: `/${locale}` }, { name: common.builder }]}
        title={content.title}
        intro={<p>{content.intro}</p>}>
        <BuilderCta
          href={href}
          label={content.cta}
          location="landing-intro"
        />
        <PublicSection
          id="strengths"
          title={content.strengthsTitle}>
          <ul className="grid gap-4 sm:grid-cols-2">
            {content.strengths.map((strength) => (
              <li
                key={strength.title}
                className={cn("p-5", publicCardClass())}>
                <h3 className="text-base font-semibold text-white">{strength.title}</h3>
                <p className="mt-2 text-sm text-white/75">{strength.text}</p>
              </li>
            ))}
          </ul>
        </PublicSection>
        <PublicSection
          id="steps"
          title={content.stepsTitle}>
          <ol className="flex flex-col gap-3">
            {content.steps.map((step, index) => (
              <li
                key={step.name}
                className={cn("flex gap-4 p-5", publicCardClass())}>
                <span
                  aria-hidden="true"
                  className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-white">
                  {index + 1}
                </span>
                <div>
                  <h3 className="text-base font-semibold text-white">{step.name}</h3>
                  <p className="mt-1 text-sm text-white/75">{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
          <BuilderCta
            href={href}
            label={common.createSheet}
            location="landing-steps"
          />
        </PublicSection>
        <PublicSection
          id="example"
          title={content.exampleTitle}>
          <p>{content.exampleText}</p>
          <Image
            src={SHOWCASE_ASSETS.features.characterSheet}
            alt={content.exampleAlt}
            width={4112}
            height={2570}
            sizes="(min-width: 896px) 832px, 100vw"
            className="h-auto w-full rounded-[24px]"
          />
        </PublicSection>
        <PublicFaq
          title={content.faqTitle}
          items={content.faq}
        />
      </PublicArticle>
    </>
  );
}
