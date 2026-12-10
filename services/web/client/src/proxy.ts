import createMiddleware from "next-intl/middleware";
import { NextRequest } from "next/server";
import { locales, defaultLocale, Locale } from "@/i18n/request";
import { publicPathRedirect } from "@/lib/public/publicRoutes";

// Function to get the preferred locale from cookies or headers
function getPreferredLocale(request: NextRequest): Locale | null {
    // 1. Check the locale preference cookies (app setting, then the public language switcher)
    const cookieLocale = (request.cookies.get("user-preferred-locale")?.value ??
        request.cookies.get("NEXT_LOCALE")?.value) as Locale | undefined;
    if (cookieLocale && locales.includes(cookieLocale)) {
        return cookieLocale;
    }

    // 2. Check the browser's Accept-Language header
    const acceptLanguage = request.headers.get("accept-language");
    if (acceptLanguage) {
        const browserLocales = acceptLanguage
            .split(",")
            .map((lang) => lang.split(";")[0].trim().split("-")[0].toLowerCase());

        for (const lang of browserLocales) {
            if (locales.includes(lang as Locale)) {
                return lang as Locale;
            }
        }
    }

    return null;
}

const intlProxy = createMiddleware({
    // Supported locales
    locales,

    // Default locale
    defaultLocale,

    // Always display locale prefix in URL
    localePrefix: "always",

    // Custom function to determine default locale
    localeDetection: true,

    // No `Link` hreflang header: next-intl cannot know the translated public slugs, so its header contradicted the
    // `<link rel="alternate">` tags of the pages (FR-public-site — SEO).
    alternateLinks: false,

    // No `Set-Cookie` on responses: cacheable public pages (CDN); the language switchers write the cookie themselves.
    localeCookie: false,
});

export function proxy(request: NextRequest) {
    // Get user's preferred locale
    const preferredLocale = getPreferredLocale(request);

    // If a preferred locale exists and the URL is root, redirect to that locale
    if (preferredLocale && request.nextUrl.pathname === "/") {
        const url = request.nextUrl.clone();
        url.pathname = `/${preferredLocale}`;
        return Response.redirect(url);
    }

    // A public page reached with another locale's slug goes to its translation (FR-public-site — SEO pages).
    const translated = publicPathRedirect(request.nextUrl.pathname);
    if (translated) {
        const url = request.nextUrl.clone();
        url.pathname = translated;
        return Response.redirect(url, 308);
    }

    // Call the standard next-intl proxy
    return intlProxy(request);
}

export const config = {
    // Matcher to handle all routes except static files, _next, API routes and the same-origin
    // gateway prefix (FR-web-first-load-performance, requirement 18)
    matcher: ["/((?!api|gateway/|_next|.*\\..*).*)"],
};
