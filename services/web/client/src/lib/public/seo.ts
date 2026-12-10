import type { Metadata } from "next";
import { Locale, locales } from "@/i18n/request";

/** Public pages default to English (`x-default`, unknown locale), like the app: `/` serves it without a stated language. */
const defaultLocale: Locale = "en";

const APP_NAME = "CHARIOT";
const DEFAULT_BASE_URL = "https://chariot.tools";
const OG_IMAGE_SIZE = { width: 1200, height: 630 };
const TWITTER_IMAGE_SIZE = { width: 1200, height: 600 };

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
    faqItems: { question: string; answer: string }[];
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
    category: "Logiciel de jeu de role",
    classification: "Outil pour maitres du jeu et campagnes D&D",
    alternativeNames: ["Chariot", "Chariot DnD", "Chariot Donjons et Dragons", "Chariot Jeu de Rôle", "Chariot App"],
    faqItems: [
      {
        question: "Quel système de jeu supportez-vous ?",
        answer:
          "Pour le moment, nous supportons uniquement Donjons & Dragons 5ème édition, mais nous avons pour ambition de supporter d'autres systèmes de jeu à l'avenir. N'hésitez pas à nous faire part de vos suggestions !",
      },
      {
        question: "Combien de temps dure un Wheel ?",
        answer: "Un Wheel dure 8h une fois consommé, mais tant qu'il n'est pas dépensé vous pouvez le garder à vie !",
      },
      {
        question: "Que permet une session live sur Chariot ?",
        answer:
          "Pendant une session, le groupe est synchronisé en temps réel : combat et initiative, fiches joueurs, lancer de sorts, repos et actions de partie. Le MJ contrôle ce que les joueurs voient.",
      },
      {
        question: "Faut-il un compte différent pour maître du jeu et joueur ?",
        answer:
          "Non. Un seul compte Chariot donne accès à l'espace maître du jeu et à l'espace joueur. Basculez entre les deux selon votre rôle à table.",
      },
      {
        question: "Comment un joueur rejoint une session ?",
        answer:
          "Le MJ lance une session et partage le code. Dans l'espace joueur, utilisez « Rejoindre une session », choisissez votre fiche et entrez le code.",
      },
      {
        question: "Quand ai-je besoin d'un Wheel ?",
        answer:
          "Un Wheel est consommé pour lancer une session live (1 Wheel = 1 joueur pour 8h de partie). Créer campagnes, fiches et préparer hors session est gratuit. Votre premier Wheel est offert à l'inscription.",
      },
      {
        question: "Puis-je importer ma préparation existante dans Chariot ?",
        answer:
          "Pour le moment, vous ne pouvez pas importer vos préparations, cependant, vous pouvez importer des monstres et des sorts depuis la bibliothèque communautaire de Chariot.",
      },
      {
        question: "Est-ce que ça vaut vraiment 2 € par joueur ?",
        answer:
          "Un Wheel, c'est 8 heures de session live pour un joueur : fiches, combats et sorts synchronisés pour toute la table. Préparer campagnes et personnages reste gratuit. Pas d'abonnement : vous n'achetez que ce que vous jouez, et le premier Wheel est offert à l'inscription. Le prix au Wheel est dégressif grâce à nos packs adaptés aux différents profils de joueurs.",
      },
    ],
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
    faqItems: [
      {
        question: "Which game systems do you support?",
        answer:
          "For now, we only support Dungeons & Dragons 5th edition, but we plan to support other game systems in the future. Feel free to share your suggestions!",
      },
      {
        question: "How long does a Wheel last?",
        answer: "A Wheel lasts 8 hours once consumed, but as long as it is not spent, you can keep it forever!",
      },
      {
        question: "What does a live session on Chariot include?",
        answer:
          "During a session, the whole group is synchronized in real time: combat and initiative, player sheets, spell casting, rests and in-game actions. The GM controls what players see.",
      },
      {
        question: "Do I need separate accounts for game master and player?",
        answer:
          "No. One Chariot account gives you access to both the game master space and the player space. Switch between them depending on your role at the table.",
      },
      {
        question: "How does a player join a session?",
        answer:
          'The GM launches a session and shares the code. In the player space, use "Join a session", pick your character sheet and enter the code.',
      },
      {
        question: "When do I need a Wheel?",
        answer:
          "A Wheel is consumed to launch a live session (1 Wheel = 1 player for 8 hours of play). Creating campaigns, characters and preparing outside a session is free. Your first Wheel is free when you sign up.",
      },
      {
        question: "Can I import my existing preparation in Chariot?",
        answer:
          "For now, you cannot import your preparation, but you can import monsters and spells from the Chariot community library.",
      },
      {
        question: "Is it really worth €2 per player?",
        answer:
          "A Wheel is 8 hours of live play for one player: sheets, combat and spells synced for the whole table. Preparing campaigns and characters stays free. No subscription: you only buy what you play, and your first Wheel is free when you sign up. The price per Wheel decreases thanks to our packs, tailored to different player profiles.",
      },
    ],
  },
  es: {
    title: "Hoja de personaje D&D 5e y herramienta para DJ | Chariot",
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
    socialEyebrow: "Aplicacion web para directores de juego",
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
    faqItems: [
      {
        question: "¿Qué sistemas de juego soportaís?",
        answer:
          "Por ahora, solo soportamos Dungeons & Dragons 5ª edición, pero tenemos la ambición de soportar otros sistemas de juego en el futuro. ¡No dudes en hacernos llegar tus sugerencias!",
      },
      {
        question: "¿Cuánto dura un Wheel?",
        answer: "Un Wheel dura 8 horas una vez consumido, ¡pero mientras no lo gastes, puedes guardarlo de por vida!",
      },
      {
        question: "¿Qué incluye una sesión en vivo en Chariot?",
        answer:
          "Durante una sesión, el grupo está sincronizado en tiempo real: combate e iniciativa, fichas de jugadores, lanzamiento de conjuros, descansos y acciones de partida. El MJ controla lo que ven los jugadores.",
      },
      {
        question: "¿Hace falta una cuenta distinta para director de juego y jugador?",
        answer:
          "No. Una sola cuenta Chariot da acceso al espacio de director de juego y al espacio de jugador. Cambia entre ambos según tu rol en la mesa.",
      },
      {
        question: "¿Cómo se une un jugador a una sesión?",
        answer:
          "El MJ lanza una sesión y comparte el código. En el espacio jugador, usa « Unirse a una sesión », elige tu ficha e introduce el código.",
      },
      {
        question: "¿Cuándo necesito un Wheel?",
        answer:
          "Un Wheel se consume al lanzar una sesión en vivo (1 Wheel = 1 jugador por 8h de partida). Crear campañas, fichas y preparar fuera de sesión es gratis. Tu primer Wheel es gratis al registrarte.",
      },
      {
        question: "¿Puedo importar mi preparación existente en Chariot?",
        answer:
          "Por ahora, no puedes importar tu preparación, pero puedes importar monstruos y conjuros desde la biblioteca comunitaria de Chariot.",
      },
      {
        question: "¿De verdad vale 2 € por jugador?",
        answer:
          "Un Wheel son 8 horas de partida en vivo para un jugador: fichas, combates y conjuros sincronizados para toda la mesa. Preparar campañas y personajes sigue siendo gratis. Sin suscripción: solo compras lo que juegas, y el primer Wheel es gratis al registrarte. El precio por Wheel es decreciente gracias a nuestros paquetes, adaptados a los distintos perfiles de jugadores.",
      },
    ],
  },
};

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
};

/** Suffix of the legal pages' `<title>`: the brand and what it is, so these short titles still say what the site is. */
const LEGAL_TITLE_SUFFIX: Record<Locale, string> = {
  fr: "Chariot, outil D&D 5e",
  en: "Chariot, the D&D 5e tool",
  es: "Chariot, herramienta D&D 5e",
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

function getSocialImageUrl(locale: string, kind: "opengraph-image" | "twitter-image") {
  return getLocalizedUrl(locale, `/${kind}`);
}

function getSocialImages(locale: string, pageTitle: string) {
  const seo = getLocaleSeo(locale);

  return {
    openGraph: [
      {
        url: getSocialImageUrl(locale, "opengraph-image"),
        width: OG_IMAGE_SIZE.width,
        height: OG_IMAGE_SIZE.height,
        alt: `${pageTitle} - ${seo.socialSubtitle}`,
      },
    ],
    twitter: [
      {
        url: getSocialImageUrl(locale, "twitter-image"),
        width: TWITTER_IMAGE_SIZE.width,
        height: TWITTER_IMAGE_SIZE.height,
        alt: `${pageTitle} - ${seo.socialSubtitle}`,
      },
    ],
  };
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
  const socialImages = getSocialImages(locale, seo.title);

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
      images: socialImages.openGraph,
    },
    twitter: {
      card: "summary_large_image",
      title: seo.title,
      description: seo.description,
      images: socialImages.twitter,
    },
  };
}

/** Short description of a legal page, `{title}` = its localized title. */
const LEGAL_PAGE_DESCRIPTION: Record<Locale, string> = {
  fr: "{title} de Chariot, l'outil gratuit pour créer ta fiche de personnage D&D 5e et gérer tes campagnes de jeu de rôle.",
  en: "{title} of Chariot, the free tool to build your D&D 5e character sheet and run your tabletop roleplaying campaigns.",
  es: "{title} de Chariot, la herramienta gratuita para crear tu hoja de personaje de D&D 5e y gestionar tus campañas de rol.",
};

export function getLegalPageTitle(locale: string, page: "tou" | "tos" | "privacyPolicy" | "legalNotice") {
  const resolvedLocale = locale in LEGAL_PAGE_TITLES ? (locale as Locale) : "fr";
  return LEGAL_PAGE_TITLES[resolvedLocale][page];
}

export function getLegalMetadata(
  locale: string,
  page: "tou" | "tos" | "privacyPolicy" | "legalNotice",
  pathname: string,
): Metadata {
  const baseSeo = getLocaleSeo(locale);
  const pageTitle = getLegalPageTitle(locale, page);
  const resolvedLocale = resolveLocale(locale);
  const socialImages = getSocialImages(locale, `${pageTitle} | CHARIOT`);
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
      images: socialImages.openGraph,
    },
    twitter: {
      card: "summary_large_image",
      title: `${pageTitle} | CHARIOT`,
      description,
      images: socialImages.twitter,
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
  const seo = getLocaleSeo(locale);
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
      description: `${pageTitle} - ${seo.description}`,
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
      image: `${siteUrl}${getSocialImageUrl(locale, "opengraph-image")}`,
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
      mainEntity: seo.faqItems.map((item) => ({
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
