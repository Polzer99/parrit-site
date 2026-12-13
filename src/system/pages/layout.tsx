import type { Metadata } from "next";

import "@/system/fonts.css";
import "../../system/brand-os.tokens.css";
import "../../system/tokens.css";
import "@/system/system.css";
import "@/app/(rev01)/rev01.css";
import "@/system/single-page.css";

import { AnalyticsInit, RevFooter, RevHeader } from "@/system/components";
import type { Locale } from "@/system/locale";
import { organizationJsonLd } from "@/system/jsonld";
import { localizedAlternates } from "@/system/locale";

/* JSON-LD Organization — graphe d'entités Google/IA : relie parrit.ai à
   l'organisation Parrit.ai. Compléter sameAs quand la page LinkedIn
   entreprise existera. */

/**
 * PostHog is intentionally loaded only on the two public production hosts.
 * The inline guard keeps local QA, previews, private sketches and privacy
 * opt-outs entirely network-silent before the vendor script can be requested.
 */
export const POSTHOG_SNIPPET = `
(function () {
  if ((location.hostname !== 'parrit.ai' && location.hostname !== 'www.parrit.ai') || location.pathname.indexOf('/sketch/') === 0 || navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.globalPrivacyControl) return;
  // The stub intentionally exposes only capture: never identify, alias, or group.
  !function(t,e){var o,n,p,r;e.__SV||(window.posthog&&window.posthog.__loaded)||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split('.');2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement('script')).type='text/javascript',p.crossOrigin='anonymous',p.async=!0,p.src=s.api_host.replace('.i.posthog.com','-assets.i.posthog.com')+'/static/array.js',(r=t.getElementsByTagName('script')[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a='posthog',u.toString=function(t){var e='posthog';return'posthog'!==a&&(e+='.'+a),t||(e+=' (stub)'),e},o='capture'.split(' '),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);
posthog.init('phc_MBE1dFuCrRbroLzBdP7JtrH0O1JlH8F5uNs9cieSHqm', {
  api_host: 'https://eu.i.posthog.com',
  defaults: '2026-01-30',
  cookieless_mode: 'always',
  person_profiles: 'never',
  respect_dnt: true,
  autocapture: false,
  capture_pageview: 'history_change',
  capture_pageleave: true,
  disable_session_recording: true,
  enable_recording_console_log: false,
  capture_heatmaps: false,
  capture_dead_clicks: false,
  rageclick: false,
  capture_exceptions: false,
  capture_performance: false,
  disable_surveys: true,
  advanced_disable_flags: true,
  disable_external_dependency_loading: true,
  before_send: function (event) {
    if (location.pathname.indexOf('/sketch/') === 0) return null;
    var properties = event && event.properties;
    if (!properties) return event;
    var safeAttributionValue = /^[A-Za-z0-9._-]{1,80}$/;
    Object.keys(properties).forEach(function (key) {
      if ((key.indexOf('utm_') === 0 || key.indexOf('$initial_utm_') === 0) && typeof properties[key] === 'string' && !safeAttributionValue.test(properties[key])) {
        delete properties[key];
        return;
      }
      if (typeof properties[key] === 'string' && (properties[key].indexOf('http://') === 0 || properties[key].indexOf('https://') === 0)) {
        try {
          var url = new URL(properties[key], location.href);
          var allowed = new URLSearchParams();
          url.searchParams.forEach(function (value, name) {
            if ((name === 'source' || name.indexOf('utm_') === 0) && safeAttributionValue.test(value)) allowed.append(name, value);
          });
          url.search = allowed.toString();
          url.hash = '';
          properties[key] = url.toString();
        } catch (_) {
          try {
            var match = /^(https?:\\/\\/[^/?#]+)(\\/[^?#]*)?/.exec(properties[key]);
            if (!match) throw new Error('Unparseable URL');
            var origin = new URL(match[1]).origin;
            properties[key] = origin + (match[2] || '/');
          } catch (_) {
            delete properties[key];
          }
        }
      }
    });
    return event;
  }
});
}());
`;

export async function generateMetadata(locale: Locale): Promise<Metadata> {
  return {
  metadataBase: new URL("https://parrit.ai"),
  twitter: { card: "summary_large_image", images: ["https://parrit.ai/opengraph-image?v=2026-11-02"] },
  title: {
    default: "Parrit.ai · Consulting, transformation and engineering",
    template: "%s · Parrit.ai",
  },
  description:
    "Parrit.ai supports business transformation and builds the systems that make it possible.",
  alternates: {
    ...localizedAlternates("/", locale),
    types: { "application/rss+xml": [{ url: "/journal/rss.xml", title: locale === "fr" ? "Journal de Parrit.ai" : "Parrit Journal" }] },
  },
  };
}

export default function Rev01Layout({ children, locale }: Readonly<{ children: React.ReactNode; locale: Locale }>) {
  return (
    <html lang={locale}>
      {/* Shared root document, rendered only by the two app root layouts. */}
      {/* eslint-disable-next-line @next/next/no-head-element */}
      <head>
        <link rel="preload" href="/fonts/rev02/GeneralSans-Regular.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/rev02/GeneralSans-Medium.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/rev02/GeneralSans-Semibold.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/rev03/ibm-plex-mono-latin-400-normal.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/rev03/ibm-plex-mono-latin-500-normal.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd(locale)) }} />
        <script dangerouslySetInnerHTML={{ __html: POSTHOG_SNIPPET }} />
      </head>
      <body>
        <AnalyticsInit />
        <RevHeader locale={locale} />
        {children}
        <RevFooter locale={locale} />
      </body>
    </html>
  );
}
