import type { Locale } from "@/system/locale";
import { HomeIsland } from "./HomeIsland";

/** Accueil 16/12/2026 : l'île, les usages et les réalisations. */
export function SinglePage({ locale, contactQuery = "" }: { locale: Locale; contactQuery?: string }) {
  return <HomeIsland locale={locale} contactQuery={contactQuery}/>;
}
