import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { locales, type Locale } from "@/i18n/request";
import { PUBLIC_COMMON } from "@/content/public/common";
import { builderHref } from "@/lib/public/authLinks";

const COPY: Record<Locale, { title: string; text: string }> = {
  fr: { title: "Page introuvable", text: "Cette page n'existe pas ou a changé d'adresse." },
  en: { title: "Page not found", text: "This page does not exist or has moved." },
  es: { title: "Página no encontrada", text: "Esta página no existe o ha cambiado de dirección." },
  de: { title: "Seite nicht gefunden", text: "Diese Seite existiert nicht oder ist umgezogen." },
  pt: { title: "Página não encontrada", text: "Esta página não existe ou mudou de endereço." },
  it: { title: "Pagina non trovata", text: "Questa pagina non esiste o ha cambiato indirizzo." },
};

async function resolveLocale(): Promise<Locale> {
  const raw = await getLocale().catch(() => "fr");
  return (locales as readonly string[]).includes(raw) ? (raw as Locale) : "fr";
}

export async function generateMetadata(): Promise<Metadata> {
  return { title: `${COPY[await resolveLocale()].title} | Chariot`, robots: { index: false } };
}

/** 404 of the public pages (wrong locale for a translated slug, unknown class or race). */
export default async function PublicNotFound() {
  const locale = await resolveLocale();
  return (
    <main
      id="main-content"
      className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 pt-28 text-center">
      <h1 className="text-3xl font-bold text-white">{COPY[locale].title}</h1>
      <p className="text-white/80">{COPY[locale].text}</p>
      <div className="flex flex-wrap justify-center gap-4">
        <a
          href={`/${locale}`}
          className="underline underline-offset-4 text-white">
          {PUBLIC_COMMON[locale].home}
        </a>
        <a
          href={builderHref(locale)}
          className="underline underline-offset-4 text-white">
          {PUBLIC_COMMON[locale].createSheet}
        </a>
      </div>
    </main>
  );
}
