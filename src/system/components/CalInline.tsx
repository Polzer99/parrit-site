"use client";

import Cal, { getCalApi } from "@calcom/embed-react";
import { useEffect, useRef, useState } from "react";

import { CAL_LINK_COMMISSION, CAL_LINK_COMMISSION_EN, isPlaceholder } from "../../../site.config";
import { isAppointmentSource } from "@/lib/registry/cta";
import type { Locale } from "@/system/locale";
import type { BookingParameters } from "@/system/booking";

type CalendarTheme = "dark" | "light";
type ParritCalInlineProps = {
  calLink?: string;
  preview?: boolean;
  locale?: Locale;
  bookingParams?: BookingParameters;
  theme?: CalendarTheme;
  utmContentFollowsSource?: boolean;
  failureCopy?: { emailLead: string; emailOpen: string };
};

/** Options d'affichage passées à Cal.com. Fonction pure, pour qu'un test les lise sans navigateur. */
export function calUiOptions(tokenValue: (variable: string) => string, theme: CalendarTheme = "dark") {
  return {
    theme,
    // Décision de Paul du 21/11/2026 : le rendez-vous ne porte le nom de personne. Le panneau de Cal.com
    // (photo et nom de l'hôte, titre et description de l'événement) est masqué ; la page dit déjà la durée.
    hideEventTypeDetails: true,
    layout: "month_view" as const,
    styles: { align: "left" as const, branding: { brandColor: tokenValue(theme === "light" ? "var(--accent-strong)" : "var(--accent-on-dark)") } },
    cssVarsPerTheme: {
      dark: {
        "cal-brand": tokenValue("var(--accent-on-dark)"),
        "cal-bg": tokenValue("var(--ink)"),
        "cal-bg-emphasis": tokenValue("var(--ink)"),
        "cal-bg-subtle": tokenValue("var(--ink)"),
        "cal-bg-muted": tokenValue("var(--ink)"),
        "cal-text": tokenValue("var(--paper)"),
        "cal-text-emphasis": tokenValue("var(--paper)"),
        "cal-text-subtle": tokenValue("var(--g4-d)"),
        "cal-text-muted": tokenValue("var(--g4-d)"),
        "cal-border": tokenValue("var(--rule-d)"),
      },
      light: {
        "cal-brand": tokenValue("var(--accent-strong)"),
        "cal-bg": tokenValue("var(--paper)"),
        "cal-bg-emphasis": tokenValue("var(--paper2)"),
        "cal-bg-subtle": tokenValue("var(--accent-surface)"),
        "cal-bg-muted": tokenValue("var(--accent-soft)"),
        "cal-text": tokenValue("var(--ink)"),
        "cal-text-emphasis": tokenValue("var(--ink)"),
        "cal-text-subtle": tokenValue("var(--g2)"),
        "cal-text-muted": tokenValue("var(--g3)"),
        "cal-border": tokenValue("var(--rule-l)"),
      },
    },
  };
}

export function ParritCalInline({
  calLink,
  preview = false,
  locale = "en",
  bookingParams,
  theme = "dark",
  utmContentFollowsSource = false,
  failureCopy,
}: ParritCalInlineProps) {
  const resolvedCalLink = calLink ?? (locale === "fr" ? CAL_LINK_COMMISSION : CAL_LINK_COMMISSION_EN);
  const copy = locale === "fr" ? { loading: "Chargement des créneaux…" } : { loading: "Loading available times…" };
  const placeholder = isPlaceholder(resolvedCalLink);
  /* lazy + état de chargement : l'embed (~1,7 MB) ne se monte qu'à l'approche du
     viewport, et un état visible couvre les secondes où l'iframe est encore noire */
  const stageRef = useRef<HTMLDivElement>(null);
  const [mount, setMount] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [clickedSource, setClickedSource] = useState<string>();

  useEffect(() => {
    if (mount) return;
    const updateSource = (event: Event) => {
      const source = (event as CustomEvent<unknown>).detail;
      if (typeof source !== "string" || !isAppointmentSource(source)) return;
      setClickedSource(source);
    };
    window.addEventListener("parrit:appointment-source", updateSource);
    return () => window.removeEventListener("parrit:appointment-source", updateSource);
  }, [mount]);

  useEffect(() => {
    if (preview || placeholder) return;
    const node = stageRef.current;
    if (!node || typeof IntersectionObserver === "undefined") {
      let cancelled = false;
      queueMicrotask(() => {
        if (!cancelled) setMount(true);
      });
      return () => {
        cancelled = true;
      };
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setMount(true);
          observer.disconnect();
        }
      },
      { rootMargin: "400px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [placeholder, preview]);

  useEffect(() => {
    if (preview || placeholder || !mount || ready) return;

    const timeout = window.setTimeout(() => setFailed(true), 10_000);
    return () => window.clearTimeout(timeout);
  }, [placeholder, preview, mount, ready]);

  useEffect(() => {
    if (preview || placeholder || !mount) return;

    async function configureCalendar() {
      const cal = await getCalApi({ namespace: "commission" });
      cal("on", { action: "linkReady", callback: () => { setReady(true); setFailed(false); } });
      cal("on", { action: "linkFailed", callback: () => setFailed(true) });
      // The cross-origin iframe cannot inherit the parent CSS variables.
      // Resolve the canonical vars before passing colors through the embed API.
      const styles = getComputedStyle(stageRef.current ?? document.documentElement);
      const tokenValue = (variable: string) => styles.getPropertyValue(variable.slice(4, -1)).trim();
      cal("ui", calUiOptions(tokenValue, theme));
    }

    void configureCalendar();
  }, [placeholder, preview, mount, theme]);

  useEffect(() => {
    if (!mount) return;
    const stage = stageRef.current;
    if (!stage) return;
    const alignCalendarToTop = () => {
      const container = stage.querySelector<HTMLElement>(".cal-inline-container");
      if (!container) return;
      container.scrollTop = 0;
      const inline = container.querySelector<HTMLElement>("cal-inline");
      if (inline && inline.style.alignContent !== "flex-start") inline.style.alignContent = "flex-start";
      const frame = container.querySelector<HTMLIFrameElement>("iframe");
      if (frame && frame.style.alignSelf !== "flex-start") frame.style.alignSelf = "flex-start";
    };
    alignCalendarToTop();
    const observer = new MutationObserver(alignCalendarToTop);
    observer.observe(stage, { attributes: true, attributeFilter: ["style"], childList: true, subtree: true });
    return () => observer.disconnect();
  }, [mount]);

  if (placeholder) {
    return (
      <div className="launch-placeholder" role="status">
        <strong>[TO FILL]</strong>
        <span>Coaching calendar link must be configured before launch.</span>
      </div>
    );
  }

  const resolvedBookingParams = clickedSource ? {
    ...bookingParams,
    "metadata[source]": clickedSource,
    utm_source: bookingParams?.utm_source ?? "parrit.ai",
    utm_medium: bookingParams?.utm_medium ?? "website",
    utm_content: utmContentFollowsSource ? clickedSource : bookingParams?.utm_content ?? clickedSource,
  } : bookingParams;

  return (
    <div className="cal-stage" ref={stageRef}>
      <div className="cal-instrument">
        {preview ? (
          <div className="cal-preview">CAL.COM INLINE INSTRUMENT</div>
        ) : (
          <div className="cal-embed-stage" data-ready={ready || undefined}>
            {!ready ? (
              <div className="cal-loading" role="status" aria-live="polite">
                {failed && failureCopy ? <p>{failureCopy.emailLead} <a href="mailto:paul.larmaraud@parrit.ai">{failureCopy.emailOpen}</a></p> : <span>{copy.loading}</span>}
              </div>
            ) : null}
            {mount ? (
              <Cal
                namespace="commission"
                calLink={resolvedCalLink}
                className="cal-embed"
                config={{ ...resolvedBookingParams, layout: "month_view", theme }}
              />
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}
