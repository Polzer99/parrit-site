"use client";

import type { MouseEvent, ReactNode } from "react";
import { avecSource, type AppointmentSource } from "@/lib/registry/cta";
import { PROJECT_ACTION_COPY, PROJECT_ACTION_SHORT_COPY } from "@/system/booking";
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
  const actionLabel = label ?? PROJECT_ACTION_COPY[locale];
  const shortLabel = placement === "nav" && actionLabel === PROJECT_ACTION_COPY[locale]
    ? PROJECT_ACTION_SHORT_COPY[locale]
    : undefined;
  return <a className={`btn rev-button ${primary ? "exec" : "ghost"}`} href={href} onClick={navigate} data-short-label={shortLabel} aria-label={shortLabel ? actionLabel : undefined}>{shortLabel ? <span className="action-label-long">{actionLabel}</span> : actionLabel}{children}</a>;
}
