import type { Metadata } from "next";
import { getLocale } from "@/lib/server/locale";
import type { Locale } from "@/system/locale";
import { SinglePage } from "@/system/components/SinglePage";
import { localizedAlternates, localizedOpenGraph } from "@/system/locale";
import { personJsonLd } from "@/system/jsonld";

export async function generateMetadata(routeLocale?: Locale): Promise<Metadata> {
  const locale = routeLocale ?? await getLocale();
  const title = locale === "fr" ? "Parrit.ai, société d'intelligence artificielle, agents IA" : "Parrit.ai, artificial intelligence company, AI agents";
  const description = locale === "fr"
    ? "Parrit.ai réalise des audits d’IA et construit des agents d’IA, des logiciels sur mesure et des systèmes de données issus de votre savoir-faire."
    : "Parrit.ai conducts AI audits and builds AI agents, custom software and data systems from the knowledge and working methods of every company.";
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
