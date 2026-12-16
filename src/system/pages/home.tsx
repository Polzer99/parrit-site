import type { Metadata } from "next";
import { getLocale } from "@/lib/server/locale";
import type { Locale } from "@/system/locale";
import { SinglePage } from "@/system/components/SinglePage";
import { localizedAlternates, localizedOpenGraph } from "@/system/locale";
import { personJsonLd } from "@/system/jsonld";

export async function generateMetadata(routeLocale?: Locale): Promise<Metadata> {
  const locale = routeLocale ?? await getLocale();
  const title = locale === "fr" ? "Parrit.ai · Logiciels sur mesure et agents d'IA pour les PME" : "Parrit.ai · Bespoke software and AI agents for SMEs";
  const description = locale === "fr"
    ? "Nous construisons pour les PME des logiciels sur mesure et des agents d’IA reliés à vos outils."
    : "We build bespoke software and AI agents for SMEs, connecting them to the tools you already use.";
  return { title: { absolute: title }, description, alternates: localizedAlternates("/", locale), openGraph: localizedOpenGraph("/", locale, title, description) };
}
export default async function HomePage(props: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}, routeLocale?: Locale) {
  const locale = routeLocale ?? await getLocale();
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(await props?.searchParams ?? {})) {
    for (const item of Array.isArray(value) ? value : value === undefined ? [] : [value]) query.append(key, item);
  }
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd(locale)) }}/><SinglePage locale={locale} contactQuery={query.toString()}/></>;
}
