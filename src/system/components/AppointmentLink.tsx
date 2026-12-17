"use client";

import type { MouseEvent, ReactNode } from "react";
import { avecSource, type AppointmentSource } from "@/lib/registry/cta";
import { localizedPath, type Locale } from "@/system/locale";

const DEFAULT_SOURCE_BY_PLACEMENT: Record<"nav" | "hero" | "parcours" | "fin", AppointmentSource> = {
  nav: "rdv-nav",
  hero: "accueil-hero",
  parcours: "rdv-parcours",
  fin: "rdv-fin",
};

/** Décision de Paul du 08/11/2026, nuit : one action, attributed by placement. */
export function AppointmentLink({ locale, placement, query = "", children, primary = true, source: goalSource, label }: {
  locale: Locale;
  placement: "nav" | "hero" | "parcours" | "fin";
  query?: string;
  source?: AppointmentSource;
  label?: string;
  children?: ReactNode;
  primary?: boolean;
}) {
  const source = goalSource ?? DEFAULT_SOURCE_BY_PLACEMENT[placement];
  const target = "contact";
  const href = avecSource(localizedPath(`/${query ? `?${query}` : ""}#${target}`, locale), source);
  const navigate = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const destination = new URL(href, window.location.href);
    const contact = document.getElementById(target);
    if (destination.pathname !== window.location.pathname || !contact) return;
    event.preventDefault();
    window.history.pushState(null, "", avecSource(`${destination.pathname}${window.location.search}#${target}`, source));
    window.dispatchEvent(new CustomEvent("parrit:appointment-source", { detail: source }));
    contact.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" });
    contact.focus({ preventScroll: true });
  };
  // Grande taille au héros (audit 3.6), taille normale au parcours ; la barre reste un bouton secondaire.
  return <a className={`btn rev-button ${primary ? (placement === "parcours" ? "exec" : "exec large") : "ghost"}`} href={href} onClick={navigate}>{label ?? (locale === "fr" ? "Prendre rendez-vous" : "Book a call")}{children}</a>;
}
