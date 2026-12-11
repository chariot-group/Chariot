import type { Locale } from "@/i18n/request";

/** Labels shared by the public SEO pages (FR-public-site — SEO pages). */
export const PUBLIC_COMMON: Record<
  Locale,
  {
    home: string;
    breadcrumbLabel: string;
    builder: string;
    createSheet: string;
    srdNotice: string;
  }
> = {
  fr: {
    home: "Accueil",
    breadcrumbLabel: "Fil d'Ariane",
    builder: "Créer une fiche D&D 5e",
    createSheet: "Créer ma fiche gratuitement",
    srdNotice:
      "Contenu issu du System Reference Document 5.1 de Wizards of the Coast, publié sous licence Creative Commons Attribution 4.0 (CC-BY-4.0). Chariot est un outil indépendant, ni affilié ni approuvé par Wizards of the Coast.",
  },
  en: {
    home: "Home",
    breadcrumbLabel: "Breadcrumb",
    builder: "Create a D&D 5e character sheet",
    createSheet: "Create my sheet for free",
    srdNotice:
      "Content from the System Reference Document 5.1 by Wizards of the Coast, licensed under Creative Commons Attribution 4.0 (CC-BY-4.0). Chariot is an independent tool, not affiliated with nor endorsed by Wizards of the Coast.",
  },
  es: {
    home: "Inicio",
    breadcrumbLabel: "Ruta de navegación",
    builder: "Crear una hoja de D&D 5e",
    createSheet: "Crear mi hoja gratis",
    srdNotice:
      "Contenido del System Reference Document 5.1 de Wizards of the Coast, publicado bajo licencia Creative Commons Atribución 4.0 (CC-BY-4.0). Chariot es una herramienta independiente, no afiliada ni respaldada por Wizards of the Coast.",
  },
};
