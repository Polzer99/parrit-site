"use client";

import { useEffect } from "react";

import { captureTouch } from "@/lib/attribution";
import { track } from "@/lib/analytics";

const BOOKING_SOURCE = /^[a-z0-9-]{1,80}$/;

function bookingLink(anchor: HTMLAnchorElement): URL | null {
  const url = new URL(anchor.href, window.location.href);
  if (url.hash === "#contact") return url;
  if (url.pathname === "/rendez-vous" || url.pathname === "/fr/rendez-vous") return url;
  return url.hostname === "cal.com" || url.hostname.endsWith(".cal.com") ? url : null;
}

function captureBookingClick(event: MouseEvent): void {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const anchor = target.closest<HTMLAnchorElement>("a[href]");
  if (!anchor) return;
  const url = bookingLink(anchor);
  if (!url) return;
  const candidate = url.searchParams.get("source") ?? "";
  track("booking_cta_click", {
    source: BOOKING_SOURCE.test(candidate) ? candidate : "inconnue",
    placement_path: window.location.pathname,
  });
}

/* Attribution de la visite en mémoire uniquement ; mesure sans cookie si disponible. */
export function AnalyticsInit() {
  useEffect(() => {
    captureTouch();
    document.addEventListener("click", captureBookingClick);
    document.addEventListener("auxclick", captureBookingClick);
    return () => {
      document.removeEventListener("click", captureBookingClick);
      document.removeEventListener("auxclick", captureBookingClick);
    };
  }, []);

  return null;
}
