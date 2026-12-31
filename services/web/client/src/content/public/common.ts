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
    /** Accessible name of the legal links in the footer. */
    legalLabel: string;
  }
> = {
  fr: {
    home: "Accueil",
    breadcrumbLabel: "Fil d'Ariane",
    builder: "Créer une fiche D&D 5e",
    createSheet: "Créer ma fiche gratuitement",
    srdNotice:
      "Contenu issu du System Reference Document 5.1 de Wizards of the Coast, publié sous licence Creative Commons Attribution 4.0 (CC-BY-4.0). Chariot est un outil indépendant, ni affilié ni approuvé par Wizards of the Coast.",
    legalLabel: "Informations légales",
  },
  en: {
    home: "Home",
    breadcrumbLabel: "Breadcrumb",
    builder: "Create a D&D 5e character sheet",
    createSheet: "Create my sheet for free",
    srdNotice:
      "Content from the System Reference Document 5.1 by Wizards of the Coast, licensed under Creative Commons Attribution 4.0 (CC-BY-4.0). Chariot is an independent tool, not affiliated with nor endorsed by Wizards of the Coast.",
    legalLabel: "Legal information",
  },
  es: {
    home: "Inicio",
    breadcrumbLabel: "Ruta de navegación",
    builder: "Crear una hoja de D&D 5e",
    createSheet: "Crear mi hoja gratis",
    srdNotice:
      "Contenido del System Reference Document 5.1 de Wizards of the Coast, publicado bajo licencia Creative Commons Atribución 4.0 (CC-BY-4.0). Chariot es una herramienta independiente, no afiliada ni respaldada por Wizards of the Coast.",
    legalLabel: "Información legal",
  },
  de: {
    home: "Startseite",
    breadcrumbLabel: "Brotkrümelnavigation",
    builder: "D&D-5e-Charakterbogen erstellen",
    createSheet: "Meinen Bogen kostenlos erstellen",
    srdNotice:
      "Inhalte aus dem System Reference Document 5.1 von Wizards of the Coast, lizenziert unter Creative Commons Namensnennung 4.0 (CC-BY-4.0). Chariot ist ein unabhängiges Tool und steht in keiner Verbindung zu Wizards of the Coast und wird von Wizards of the Coast nicht unterstützt.",
    legalLabel: "Rechtliche Informationen",
  },
  pt: {
    home: "Início",
    breadcrumbLabel: "Trilha de navegação",
    builder: "Criar uma ficha de D&D 5e",
    createSheet: "Criar minha ficha grátis",
    srdNotice:
      "Conteúdo do System Reference Document 5.1 da Wizards of the Coast, publicado sob a licença Creative Commons Atribuição 4.0 (CC-BY-4.0). O Chariot é uma ferramenta independente, sem afiliação nem aprovação da Wizards of the Coast.",
    legalLabel: "Informações legais",
  },
  it: {
    home: "Home",
    breadcrumbLabel: "Percorso di navigazione",
    builder: "Crea una scheda D&D 5e",
    createSheet: "Crea la mia scheda gratis",
    srdNotice:
      "Contenuti tratti dal System Reference Document 5.1 di Wizards of the Coast, pubblicato con licenza Creative Commons Attribuzione 4.0 (CC-BY-4.0). Chariot è uno strumento indipendente, non affiliato a Wizards of the Coast né da essa approvato.",
    legalLabel: "Informazioni legali",
  },
};
