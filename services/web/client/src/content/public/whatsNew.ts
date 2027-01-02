import type { Locale } from "@/i18n/request";

/**
 * Home page « What's new » section: its title and the labels of the release notes viewer (those of the app popup).
 * The notes themselves come from `data/release-notes`, so each release refreshes the section.
 * @see FR-public-site — Home page, section 7; FR-release-notes
 */
export const WHATS_NEW_SECTION: Record<
  Locale,
  { title: string; viewer: { versionsNav: string; versionSelect: string; latest: string } }
> = {
  fr: {
    title: "Quoi de neuf sur Chariot",
    viewer: { versionsNav: "Versions", versionSelect: "Choisir une version", latest: "Actuelle" },
  },
  en: {
    title: "What's new in Chariot",
    viewer: { versionsNav: "Versions", versionSelect: "Choose a version", latest: "Current" },
  },
  es: {
    title: "Novedades en Chariot",
    viewer: { versionsNav: "Versiones", versionSelect: "Elegir una versión", latest: "Actual" },
  },
  de: {
    title: "Neuigkeiten bei Chariot",
    viewer: { versionsNav: "Versionen", versionSelect: "Version auswählen", latest: "Aktuell" },
  },
  pt: {
    title: "Novidades no Chariot",
    viewer: { versionsNav: "Versões", versionSelect: "Escolher uma versão", latest: "Atual" },
  },
  it: {
    title: "Novità su Chariot",
    viewer: { versionsNav: "Versioni", versionSelect: "Scegli una versione", latest: "Attuale" },
  },
};
