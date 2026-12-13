import type { Metadata } from "next";
import { getLocale } from "@/lib/server/locale";
import type { Locale } from "@/system/locale";
import { BOOKING_COPY, bookingParameters, type BookingSearchParams } from "@/system/booking";
import { ParritCalInline } from "@/system/components/CalInline";
import { localizedAlternates, localizedOpenGraph } from "@/system/locale";
import { CAL_LINK_COMMISSION, CAL_LINK_COMMISSION_EN, CAL_LINK_CONSULTING } from "../../../site.config";
import "@/system/booking.css";

export async function generateMetadata(routeLocale?: Locale): Promise<Metadata> {
  const locale = routeLocale ?? await getLocale();
  const copy = BOOKING_COPY[locale];
  return {
    title: copy.metaTitle,
    description: copy.description,
    robots: { index: false, follow: true },
    alternates: localizedAlternates("/rendez-vous", locale),
    openGraph: localizedOpenGraph("/rendez-vous", locale, copy.metaTitle, copy.description),
  };
}

export default async function BookingPage({ searchParams }: { searchParams: Promise<BookingSearchParams> }, routeLocale?: Locale) {
  const locale = routeLocale ?? await getLocale();
  const copy = BOOKING_COPY[locale];
  const search = await searchParams;
  const parameters = bookingParameters(search);
  const consultingParameters = bookingParameters({ ...search, source: "rdv-consulting" });
  const consultingQuery = new URLSearchParams();
  for (const [key, value] of Object.entries(consultingParameters)) consultingQuery.set(key, Array.isArray(value) ? value[0] : value);
  return <main className="rev-page" lang={locale} data-brand-mode="accessible">
    <div className="rev-wrap booking-page">
      <h1>{copy.title}</h1>
      <p>{copy.description}</p>
      <div id="reservation" tabIndex={-1}><ParritCalInline key={JSON.stringify(parameters)} locale={locale} bookingParams={parameters} /></div>
      <noscript><p><a className="booking-direct" href={`https://cal.com/${locale === "fr" ? CAL_LINK_COMMISSION : CAL_LINK_COMMISSION_EN}`}>{copy.action}</a></p></noscript>
      <a className="booking-email" href="mailto:paul.larmaraud@parrit.ai">{copy.email}</a>
      <p className="booking-consulting"><a href={`https://cal.com/${CAL_LINK_CONSULTING}?${consultingQuery.toString()}`}>{locale === "fr" ? "Paul Larmaraud · consulting IA" : "Paul Larmaraud · AI consulting"}</a></p>
    </div>
  </main>;
}
