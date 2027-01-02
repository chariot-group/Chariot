import type { Metadata, ResolvedMetadata } from "next";
import { Locale, locales } from "@/i18n/request";
import { SHOWCASE_ASSETS } from "@/constants/public/showcase-assets";
import { HOME_FAQ_ITEMS } from "@/content/public/homeFaq";
import deMessages from "@/../messages/de.json";
import enMessages from "@/../messages/en.json";
import esMessages from "@/../messages/es.json";
import frMessages from "@/../messages/fr.json";
import itMessages from "@/../messages/it.json";
import ptMessages from "@/../messages/pt.json";

/** Public pages default to English (`x-default`, unknown locale), like the app: `/` serves it without a stated language. */
const defaultLocale: Locale = "en";

const APP_NAME = "CHARIOT";
const DEFAULT_BASE_URL = "https://chariot.tools";

const SEO_BY_LOCALE: Record<
  Locale,
  {
    title: string;
    description: string;
    keywords: string[];
    ogLocale: string;
    socialEyebrow: string;
    socialSubtitle: string;
    softwareFeatures: string[];
    category: string;
    classification: string;
    alternativeNames: string[];
  }
> = {
  fr: {
    title: "Fiche de personnage D&D 5e et outil MJ en français | Chariot",
    description:
      "Crée ta fiche de personnage D&D 5e avec un assistant guidé gratuit, puis joue avec ta table : fiches synchronisées, combats, initiative et campagnes.",
    keywords: [
      "créer fiche personnage D&D",
      "fiche de personnage D&D 5e",
      "créateur de personnage D&D",
      "fiche personnage DnD PDF",
      "création de personnage D&D 5e",
      "générateur de personnage D&D",
      "Chariot",
      "jeu de rôle",
      "application maître du jeu",
      "outil MJ",
      "gestion campagne D&D",
      "suivi combats JDR",
      "initiative tracker Donjons et Dragons",
      "outil maître du jeu Donjons et Dragons",
      "application campagne jeu de rôle",
      "chariot donjons et dragons",
      "chariot dnd",
      "chariot jeu de rôle",
      "outil jeu de rôle",
      "app jeu de rôle",
      "application jeu de rôle",
      "site jeu de rôle",
      "chariot app",
    ],
    ogLocale: "fr_FR",
    socialEyebrow: "Application & site jeu de rôle pour MJ",
    socialSubtitle:
      "Outil jeu de rôle : campagnes, combats, initiative et librairie de sorts et monstres pour Donjons et Dragons (DnD) et autres JDR.",
    softwareFeatures: [
      "Sessions multijoueurs en temps réel",
      "Suivi d'initiative et de combats",
      "Fiches de personnages D&D 5e",
      "Librairie communautaire de sorts et monstres",
    ],
    category: "Logiciel de jeu de rôle",
    classification: "Outil pour maîtres du jeu et campagnes D&D",
    alternativeNames: ["Chariot", "Chariot DnD", "Chariot Donjons et Dragons", "Chariot Jeu de Rôle", "Chariot App"],
  },
  en: {
    title: "D&D 5e Character Sheet Builder and GM Tool | Chariot",
    description:
      "Build your D&D 5e character sheet with a free guided builder, then play with your table: synced sheets, combat, initiative and campaigns.",
    keywords: [
      "D&D character creator",
      "D&D 5e character builder",
      "dnd character sheet",
      "D&D character sheet PDF",
      "free character builder 5e",
      "dnd character generator",
      "Chariot",
      "TTRPG tool",
      "D&D app",
      "game master app",
      "battle tracker",
      "initiative tracker",
      "DnD campaign manager",
      "virtual gm assistant",
      "tabletop roleplaying campaign tool",
      "chariot app",
      "chariot tools",
      "chariot tool",
      "ttrpg tools",
      "ttrpg app",
      "website app",
    ],
    ogLocale: "en_US",
    socialEyebrow: "TTRPG tools & app for game masters",
    socialSubtitle:
      "Chariot Tools: campaign management, combat tracking, initiative and spell & monster library for D&D and other TTRPGs.",
    softwareFeatures: [
      "Real-time multiplayer sessions",
      "Combat and initiative tracking",
      "D&D 5e character sheets",
      "Community library of spells and monsters",
    ],
    category: "Role-playing game software",
    classification: "Game master software for D&D and TTRPG campaigns",
    alternativeNames: ["Chariot", "Chariot Tools", "Chariot App", "Chariot DnD", "Chariot TTRPG"],
  },
  es: {
    title: "Hoja de personaje D&D 5e y herramienta para MJ | Chariot",
    description:
      "Crea tu hoja de personaje de D&D 5e con un asistente guiado gratuito y juega con tu mesa: hojas sincronizadas, combates, iniciativa y campañas.",
    keywords: [
      "crear personaje D&D",
      "hoja de personaje D&D 5e",
      "creador de personajes D&D",
      "hoja de personaje D&D PDF",
      "generador de personajes D&D 5e",
      "crear hoja de personaje dnd",
      "Chariot",
      "aplicación rol de mesa",
      "herramienta director de juego",
      "seguimiento combates D&D",
      "gestión de campañas D&D",
      "app para director de juego",
      "herramienta campañas rol de mesa",
    ],
    ogLocale: "es_ES",
    socialEyebrow: "Aplicación web para directores de juego",
    socialSubtitle:
      "Gestiona campañas, combates, iniciativa y biblioteca de conjuros y monstruos para D&D y otros juegos de rol de mesa.",
    softwareFeatures: [
      "Sesiones multijugador en tiempo real",
      "Seguimiento de combate e iniciativa",
      "Fichas de personaje D&D 5e",
      "Biblioteca comunitaria de conjuros y monstruos",
    ],
    category: "Software de juego de rol",
    classification: "Herramienta para directores de juego y campañas de D&D",
    alternativeNames: ["Chariot", "Chariot App", "Chariot DnD", "Chariot Rol de Mesa"],
  },
  de: {
    title: "D&D 5e Charakterbogen erstellen & SL-Tool | Chariot",
    description:
      "Erstelle deinen D&D 5e Charakterbogen mit einem kostenlosen Assistenten und spiele am Tisch: synchronisierte Bögen, Kämpfe, Initiative, Kampagnen.",
    keywords: [
      "D&D Charakter erstellen",
      "D&D 5e Charakterbogen",
      "DnD Charakterbogen deutsch",
      "D&D Charakterbogen PDF",
      "D&D Charakter Generator",
      "DnD 5e Charaktererstellung",
      "Chariot",
      "Pen and Paper App",
      "Spielleiter Tool",
      "D&D Kampagne verwalten",
      "Initiative Tracker D&D",
      "Kampf Tracker Pen and Paper",
      "App für Spielleiter",
    ],
    ogLocale: "de_DE",
    socialEyebrow: "Pen-&-Paper-App für Spielleiter",
    socialSubtitle:
      "Kampagnen, Kämpfe, Initiative und eine Bibliothek mit Zaubern und Monstern für D&D und andere Pen-&-Paper-Rollenspiele.",
    softwareFeatures: [
      "Mehrspieler-Sitzungen in Echtzeit",
      "Kampf- und Initiative-Tracker",
      "D&D-5e-Charakterbögen",
      "Community-Bibliothek mit Zaubern und Monstern",
    ],
    category: "Rollenspiel-Software",
    classification: "Werkzeug für Spielleiter und D&D-Kampagnen",
    alternativeNames: ["Chariot", "Chariot App", "Chariot DnD", "Chariot Pen and Paper"],
  },
  pt: {
    title: "Ficha de personagem D&D 5e e ferramenta do Mestre | Chariot",
    description:
      "Crie sua ficha de personagem de D&D 5e com um assistente guiado grátis e jogue com sua mesa: fichas sincronizadas, combates, iniciativa e campanhas.",
    keywords: [
      "criar ficha D&D",
      "ficha de personagem D&D 5e",
      "ficha D&D 5e em português",
      "criador de personagem D&D",
      "ficha de personagem D&D PDF",
      "gerador de personagem D&D 5e",
      "Chariot",
      "aplicativo RPG de mesa",
      "ferramenta para mestre de RPG",
      "gerenciar campanha D&D",
      "rastreador de iniciativa D&D",
      "controle de combate RPG",
      "app para mestre de RPG",
    ],
    ogLocale: "pt_BR",
    socialEyebrow: "Aplicativo de RPG de mesa para Mestres",
    socialSubtitle:
      "Gerencie campanhas, combates, iniciativa e uma biblioteca de magias e monstros para D&D e outros RPGs de mesa.",
    softwareFeatures: [
      "Sessões multijogador em tempo real",
      "Controle de combate e iniciativa",
      "Fichas de personagem D&D 5e",
      "Biblioteca da comunidade de magias e monstros",
    ],
    category: "Software de RPG de mesa",
    classification: "Ferramenta para Mestres e campanhas de D&D",
    alternativeNames: ["Chariot", "Chariot App", "Chariot DnD", "Chariot RPG de Mesa"],
  },
  it: {
    title: "Scheda personaggio D&D 5e e strumento per il GM | Chariot",
    description:
      "Crea la tua scheda personaggio D&D 5e con una procedura guidata gratuita e gioca al tavolo: schede sincronizzate, scontri, iniziativa e campagne.",
    keywords: [
      "creare scheda personaggio D&D",
      "scheda personaggio D&D 5e",
      "scheda D&D 5e italiano",
      "creazione personaggio D&D",
      "scheda personaggio D&D PDF",
      "generatore di personaggi D&D 5e",
      "Chariot",
      "app gioco di ruolo",
      "strumento per game master",
      "gestione campagna D&D",
      "tracker iniziativa D&D",
      "gestione combattimento GDR",
      "app per dungeon master",
    ],
    ogLocale: "it_IT",
    socialEyebrow: "App per giochi di ruolo e Game Master",
    socialSubtitle:
      "Gestisci campagne, scontri, iniziativa e una libreria di incantesimi e mostri per D&D e altri giochi di ruolo da tavolo.",
    softwareFeatures: [
      "Sessioni multigiocatore in tempo reale",
      "Gestione di combattimento e iniziativa",
      "Schede personaggio D&D 5e",
      "Libreria della community di incantesimi e mostri",
    ],
    category: "Software per giochi di ruolo",
    classification: "Strumento per Game Master e campagne di D&D",
    alternativeNames: ["Chariot", "Chariot App", "Chariot DnD", "Chariot Gioco di Ruolo"],
  },
};

const PUBLIC_FAQ_MESSAGES: Record<Locale, Record<string, string>> = {
  fr: frMessages.public.faq,
  en: enMessages.public.faq,
  es: esMessages.public.faq,
  de: deMessages.public.faq,
  pt: ptMessages.public.faq,
  it: itMessages.public.faq,
};

/**
 * Questions and answers of the home `FAQPage`, read from the same messages as the visible FAQ so both never diverge.
 * @see FR-public-site — Indexing (FAQ structured data matches the visible FAQ)
 */
export function getHomeFaqItems(locale: string): { question: string; answer: string }[] {
  const faq = PUBLIC_FAQ_MESSAGES[resolveLocale(locale)];
  return HOME_FAQ_ITEMS.map(({ question, answer }) => ({ question: faq[question], answer: faq[answer] }));
}

const LEGAL_PAGE_TITLES: Record<Locale, Record<"tou" | "tos" | "privacyPolicy" | "legalNotice", string>> = {
  fr: {
    tou: "Conditions générales d'utilisation",
    tos: "Conditions générales de vente",
    privacyPolicy: "Politique de confidentialité",
    legalNotice: "Mentions légales",
  },
  en: {
    tou: "Terms of use",
    tos: "Terms of sale",
    privacyPolicy: "Privacy policy",
    legalNotice: "Legal notices",
  },
  es: {
    tou: "Términos de uso",
    tos: "Términos de venta",
    privacyPolicy: "Política de privacidad",
    legalNotice: "Avisos legales",
  },
  de: {
    tou: "Nutzungsbedingungen",
    tos: "Allgemeine Verkaufsbedingungen",
    privacyPolicy: "Datenschutzerklärung",
    legalNotice: "Impressum",
  },
  pt: {
    tou: "Termos de uso",
    tos: "Termos de venda",
    privacyPolicy: "Política de privacidade",
    legalNotice: "Avisos legais",
  },
  it: {
    tou: "Condizioni generali di utilizzo",
    tos: "Condizioni generali di vendita",
    privacyPolicy: "Informativa sulla privacy",
    legalNotice: "Note legali",
  },
};

/** Suffix of the legal pages' `<title>`: the brand and what it is, so these short titles still say what the site is. */
const LEGAL_TITLE_SUFFIX: Record<Locale, string> = {
  fr: "Chariot, outil D&D 5e",
  en: "Chariot, the D&D 5e tool",
  es: "Chariot, herramienta D&D 5e",
  de: "Chariot, Tool für D&D 5e",
  pt: "Chariot, ferramenta D&D 5e",
  it: "Chariot, strumento D&D 5e",
};

const SHARED_METADATA: Metadata = {
  metadataBase: getSiteBaseUrl(),
  applicationName: APP_NAME,
  creator: APP_NAME,
  publisher: APP_NAME,
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico", sizes: "any" },
    ],
    apple: "/favicon.svg",
  },
  authors: [
    {
      name: "Hugo Piedanna",
      url: "https://piedanna.dev/",
    },
    {
      name: "Elvis Pichou",
      url: "https://www.linkedin.com/in/elvis-pichou/",
    },
  ],
};

export function getSiteBaseUrl() {
  // The site's own address (canonical, hreflang, sitemap, robots), never the app's: FR-public-site — Indexing.
  const rawUrl = process.env.NEXT_PUBLIC_SITE_URL || DEFAULT_BASE_URL;
  try {
    return new URL(rawUrl);
  } catch {
    return new URL(DEFAULT_BASE_URL);
  }
}

function resolveLocale(locale: string): Locale {
  return locale in SEO_BY_LOCALE ? (locale as Locale) : defaultLocale;
}

function getLocalizedUrl(locale: string, pathname = "") {
  return `/${resolveLocale(locale)}${pathname}`;
}

function getLocaleAlternates(pathname = "") {
  const alternates = locales.reduce<Record<string, string>>((acc, locale) => {
    acc[locale] = `/${locale}${pathname}`;
    return acc;
  }, {});

  alternates["x-default"] = `/${defaultLocale}${pathname}`;

  return alternates;
}

function getAlternateOgLocales(locale: Locale) {
  return locales
    .filter((currentLocale) => currentLocale !== locale)
    .map((currentLocale) => SEO_BY_LOCALE[currentLocale].ogLocale);
}

export function getSharedMetadata(): Metadata {
  return SHARED_METADATA;
}

export function getLocaleSeo(locale: string) {
  return SEO_BY_LOCALE[resolveLocale(locale)];
}

export function getSocialImageContent(locale: string) {
  const resolvedLocale = resolveLocale(locale);
  const seo = SEO_BY_LOCALE[resolvedLocale];

  return {
    locale: resolvedLocale,
    eyebrow: seo.socialEyebrow,
    title: seo.title.replace(/\s*\|\s*CHARIOT$/i, ""),
    subtitle: seo.socialSubtitle,
  };
}

export function getHomepageMetadata(locale: string): Metadata {
  const seo = getLocaleSeo(locale);
  const resolvedLocale = resolveLocale(locale);

  return {
    title: seo.title,
    description: seo.description,
    category: seo.category,
    classification: seo.classification,
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
    keywords: seo.keywords,
    alternates: {
      canonical: `/${resolvedLocale}`,
      languages: getLocaleAlternates(),
    },
    openGraph: {
      title: seo.title,
      description: seo.description,
      type: "website",
      siteName: APP_NAME,
      locale: seo.ogLocale,
      alternateLocale: getAlternateOgLocales(resolvedLocale),
      url: getLocalizedUrl(locale),
      // No `images`: the `[locale]/opengraph-image` route provides them under the URL Next generates (hashed in
      // production builds); a hand-written `/{locale}/opengraph-image` URL served the app's HTML (FR-public-site).
    },
    twitter: {
      card: "summary_large_image",
      title: seo.title,
      description: seo.description,
    },
  };
}

/** Short description of a legal page, `{title}` = its localized title. */
const LEGAL_PAGE_DESCRIPTION: Record<Locale, string> = {
  fr: "{title} de Chariot, l'outil gratuit pour créer ta fiche de personnage D&D 5e et gérer tes campagnes de jeu de rôle.",
  en: "{title} of Chariot, the free tool to build your D&D 5e character sheet and run your tabletop roleplaying campaigns.",
  es: "{title} de Chariot, la herramienta gratuita para crear tu hoja de personaje de D&D 5e y gestionar tus campañas de rol.",
  de: "{title} von Chariot, dem kostenlosen Tool für deinen D&D-5e-Charakterbogen und deine Pen-&-Paper-Kampagnen.",
  pt: "{title} do Chariot, a ferramenta grátis para criar sua ficha de personagem de D&D 5e e gerenciar suas campanhas de RPG.",
  it: "{title} di Chariot, lo strumento gratuito per creare la tua scheda personaggio D&D 5e e gestire le tue campagne di ruolo.",
};

export function getLegalPageTitle(locale: string, page: "tou" | "tos" | "privacyPolicy" | "legalNotice") {
  const resolvedLocale = locale in LEGAL_PAGE_TITLES ? (locale as Locale) : "fr";
  return LEGAL_PAGE_TITLES[resolvedLocale][page];
}

export function getLegalMetadata(
  locale: string,
  page: "tou" | "tos" | "privacyPolicy" | "legalNotice",
  pathname: string,
  /** Resolved parent metadata: a page's own `openGraph` / `twitter` drops the inherited images, so they are copied. */
  parent?: Pick<ResolvedMetadata, "openGraph" | "twitter">,
): Metadata {
  const baseSeo = getLocaleSeo(locale);
  const pageTitle = getLegalPageTitle(locale, page);
  const resolvedLocale = resolveLocale(locale);
  // Own short description: the home description prefixed by the title was too long and duplicated (FR-public-site — SEO).
  const description = LEGAL_PAGE_DESCRIPTION[resolvedLocale].replace("{title}", pageTitle);

  return {
    // Same fallback as the title itself (`getLegalPageTitle`), so title and suffix share one language.
    title: `${pageTitle} | ${LEGAL_TITLE_SUFFIX[locale in LEGAL_TITLE_SUFFIX ? (locale as Locale) : "fr"]}`,
    description,
    keywords: baseSeo.keywords,
    category: baseSeo.category,
    classification: baseSeo.classification,
    alternates: {
      canonical: `/${resolvedLocale}${pathname}`,
      languages: getLocaleAlternates(pathname),
    },
    openGraph: {
      title: `${pageTitle} | CHARIOT`,
      description,
      type: "article",
      siteName: APP_NAME,
      locale: baseSeo.ogLocale,
      alternateLocale: getAlternateOgLocales(resolvedLocale),
      url: getLocalizedUrl(locale, pathname),
      // The locale card of the `[locale]/opengraph-image` route, under the URL Next generated for it.
      images: parent?.openGraph?.images,
    },
    twitter: {
      card: "summary_large_image",
      title: `${pageTitle} | CHARIOT`,
      description,
      images: parent?.twitter?.images,
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
  };
}

export function getLegalStructuredData(
  locale: string,
  page: "tou" | "tos" | "privacyPolicy" | "legalNotice",
  pathname: string,
) {
  const resolvedLocale = resolveLocale(locale);
  const pageTitle = getLegalPageTitle(locale, page);
  const fullTitle = `${pageTitle} | ${APP_NAME}`;
  const siteUrl = getSiteBaseUrl().origin;
  const pageUrl = `${siteUrl}/${resolvedLocale}${pathname}`;

  return [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      "@id": `${pageUrl}#breadcrumb`,
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: APP_NAME,
          item: `${siteUrl}/${resolvedLocale}`,
        },
        {
          "@type": "ListItem",
          position: 2,
          name: pageTitle,
          item: pageUrl,
        },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      "@id": pageUrl,
      url: pageUrl,
      name: fullTitle,
      // Same short description as the meta description (getLegalMetadata).
      description: LEGAL_PAGE_DESCRIPTION[resolvedLocale].replace("{title}", pageTitle),
      inLanguage: resolvedLocale,
      isPartOf: { "@id": `${siteUrl}#website` },
      publisher: { "@id": `${siteUrl}#organization` },
      breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
    },
  ];
}

export function getHomepageStructuredData(locale: string) {
  const resolvedLocale = resolveLocale(locale);
  const seo = getLocaleSeo(locale);
  const siteUrl = getSiteBaseUrl().origin;
  const localizedUrl = `${siteUrl}${getLocalizedUrl(locale)}`;
  const logoUrl = `${siteUrl}/logo.svg`;
  const receiverEmail = process.env.NEXT_PUBLIC_RECEIVER_EMAIL;

  const organizationSchema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${siteUrl}#organization`,
    name: APP_NAME,
    alternateName: seo.alternativeNames,
    url: siteUrl,
    logo: logoUrl,
    description: seo.description,
  };

  if (receiverEmail) {
    organizationSchema.email = receiverEmail;
  }

  return [
    organizationSchema,
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": `${siteUrl}#website`,
      url: localizedUrl,
      name: APP_NAME,
      inLanguage: resolvedLocale,
      description: seo.description,
      publisher: {
        "@id": `${siteUrl}#organization`,
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: APP_NAME,
      alternateName: seo.alternativeNames,
      applicationCategory: "GameApplication",
      operatingSystem: "Web",
      browserRequirements: "Requires JavaScript. Requires HTML5.",
      isAccessibleForFree: true,
      inLanguage: resolvedLocale,
      availableLanguage: locales,
      url: localizedUrl,
      // Static app screenshots: stable URLs, unlike the generated social card (hashed per build).
      image: `${siteUrl}${SHOWCASE_ASSETS.features.characterBuilder}`,
      screenshot: Object.values(SHOWCASE_ASSETS.features).map((path) => `${siteUrl}${path}`),
      // The account and preparation are free; live sessions use Wheels (google needs an offer for the rich result).
      offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
      description: seo.description,
      featureList: seo.softwareFeatures,
      genre: ["Tabletop role-playing game", "Dungeons & Dragons"],
      publisher: {
        "@id": `${siteUrl}#organization`,
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "@id": `${localizedUrl}#faq`,
      inLanguage: resolvedLocale,
      mainEntity: getHomeFaqItems(locale).map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.answer,
        },
      })),
    },
  ];
}

/* ------------------------------------------------------------------------------------------------------------ */
/* SEO pages of the builder (FR-public-site — SEO pages, Indexing)                                               */
/* ------------------------------------------------------------------------------------------------------------ */

type PageMetadataInput = {
  locale: string;
  /** Path of the page, locale included (`/fr/creer-fiche-personnage-dnd-5e`). */
  path: string;
  title: string;
  description: string;
  /** `hreflang` alternates (paths), `x-default` included. */
  languages: Record<string, string>;
  type?: "website" | "article";
};

/** Title, description, self canonical, alternates and social cards of a public SEO page. */
export function getPageMetadata({
  locale,
  path,
  title,
  description,
  languages,
  type = "website",
}: PageMetadataInput): Metadata {
  const seo = getLocaleSeo(locale);
  const resolvedLocale = resolveLocale(locale);
  // Social images come from the page's own opengraph-image / twitter-image routes (titled with the page).
  return {
    title,
    description,
    alternates: { canonical: path, languages },
    robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large" } },
    openGraph: {
      title,
      description,
      type,
      siteName: APP_NAME,
      locale: seo.ogLocale,
      alternateLocale: getAlternateOgLocales(resolvedLocale),
      url: path,
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

/** `BreadcrumbList` from the home page to the page (`[name, path]` pairs, home excluded). */
export function breadcrumbSchema(locale: string, trail: [string, string][]) {
  const siteUrl = getSiteBaseUrl().origin;
  const resolvedLocale = resolveLocale(locale);
  const items: [string, string][] = [[APP_NAME, `/${resolvedLocale}`], ...trail];
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map(([name, path], index) => ({
      "@type": "ListItem",
      position: index + 1,
      name,
      item: `${siteUrl}${path}`,
    })),
  };
}

export function faqSchema(locale: string, path: string, items: { question: string; answer: string }[]) {
  const siteUrl = getSiteBaseUrl().origin;
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": `${siteUrl}${path}#faq`,
    inLanguage: resolveLocale(locale),
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
}

export function howToSchema(locale: string, path: string, name: string, steps: { name: string; text: string }[]) {
  const siteUrl = getSiteBaseUrl().origin;
  return {
    "@context": "https://schema.org",
    "@type": "HowTo",
    "@id": `${siteUrl}${path}#howto`,
    name,
    inLanguage: resolveLocale(locale),
    totalTime: "PT10M",
    tool: [{ "@type": "HowToTool", name: APP_NAME }],
    step: steps.map((step, index) => ({ "@type": "HowToStep", position: index + 1, name: step.name, text: step.text })),
  };
}

/** The builder as a free web application (builder landing pages). */
export function builderAppSchema(locale: string, path: string, name: string, description: string) {
  const siteUrl = getSiteBaseUrl().origin;
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    "@id": `${siteUrl}${path}#app`,
    name,
    description,
    url: `${siteUrl}${path}`,
    applicationCategory: "GameApplication",
    operatingSystem: "Web",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
    inLanguage: resolveLocale(locale),
    publisher: { "@id": `${siteUrl}#organization` },
  };
}
