import type { Metadata } from "next";
import { Inter_Tight } from "next/font/google";
import "./public.css";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { locales } from "@/i18n/request";
import Header from "@/components/public/layout/Header";
import Footer from "@/components/public/layout/Footer";
import { getSharedMetadata } from "@/lib/public/seo";
import { PostHogProvider } from "@/components/public/analytics/PostHogProvider";
import { PostHogPageView } from "@/components/public/analytics/PostHogPageView";
import { ConsentBanner } from "@/components/public/analytics/ConsentBanner";
import ReferralCodeCapture from "@/components/ReferralCodeCapture";

const interTight = Inter_Tight({
  variable: "--font-inter-tight",
  subsets: ["latin"],
});

export const metadata: Metadata = getSharedMetadata();

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

/**
 * Root layout of the public pages (home, legal pages, SEO pages): rendered on the server, no Keycloak, no store,
 * no authenticated shell; only the `public` messages reach the browser.
 * @see FR-public-site — Authentication on public pages, Performance and accessibility
 */
export default async function PublicLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}>) {
  const { locale } = await params;
  setRequestLocale(locale);
  const messages = await getMessages();
  const t = (messages.public as { a11y?: { skipToContent?: string } } | undefined)?.a11y;

  return (
    <html lang={locale}>
      <body className={`${interTight.variable} w-full antialiased font-sans`}>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-100 focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:text-on-white">
          {t?.skipToContent ?? "Skip to content"}
        </a>
        {/* The language select is the app one: it reads the language names of the profile (FR-public-site). */}
        <NextIntlClientProvider
          messages={{
            // Default labels of the base components (close, more info…).
            ui: messages.ui,
            public: messages.public,
            ProfilePage: { languages: (messages.ProfilePage as { languages: unknown }).languages },
          }}>
          <PostHogProvider>
            <PostHogPageView />
            {/* The profile referral link lands here: keep its code for the first login (FR-public-site). */}
            <ReferralCodeCapture />
            <div className="bg-background w-full overflow-hidden">
              <Header />
              {children}
              <Footer />
            </div>
            <ConsentBanner />
          </PostHogProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
