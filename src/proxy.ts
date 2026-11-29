import { NextRequest, NextResponse } from "next/server";

import {
  barePathname,
  isLocale,
  isJournalArticlePath,
  localeFromAcceptLanguage,
  localizedPath,
  LOCALE_COOKIE,
  LOCALE_HEADER,
  PATHNAME_HEADER,
  TRANSLATED_PATHS,
} from "@/system/locale";
const RETIRED_JOURNAL_SLUGS = new Set([
  "ai-prospecting-weak-signals", "automated-invoicing-with-ai", "automated-legal-intelligence-for-lawyers", "whatsapp-business-agent", "automated-crm-for-smes", "measuring-sap-adoption-with-ai", "agent-ia-entreprise", "agent-ia-vs-rpa", "comment-integrer-agent-ia", "comment-deployer-llm-entreprise", "rgpd-llm-securite", "claude-code-vs-chatgpt", "claude-code-pour-non-dev", "automatiser-veille-juridique", "mcp-anthropic-explication",
]);

// Search, AI and link-preview crawlers must see stable URLs without negotiation.
const BOT = /bot|crawler|spider|slurp|bingpreview|facebookexternalhit|google-inspectiontool|googleother|adsbot|mediapartners-google|chatgpt|claude|perplexity|bytespider|amazonbot|applebot|ia_archiver/i;

export function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const bare = barePathname(pathname);
  const translated = TRANSLATED_PATHS.includes(bare);
  const frenchChrome = translated || isJournalArticlePath(bare);
  const french = pathname !== bare;
  const queryLocale = request.nextUrl.searchParams.get("lang");
  const safeMethod = request.method === "GET" || request.method === "HEAD";

  if (isJournalArticlePath(bare) && RETIRED_JOURNAL_SLUGS.has(bare.slice("/journal/".length))) {
    return new NextResponse(null, { status: 410, headers: { "Cache-Control": "public, max-age=3600" } });
  }

  if (safeMethod && isLocale(queryLocale) && !isJournalArticlePath(bare)) {
    const url = request.nextUrl.clone();
    url.pathname = localizedPath(bare, queryLocale);
    url.searchParams.delete("lang");
    const response = NextResponse.redirect(url, 301);
    // A legacy explicit choice must also suppress negotiation on the next hop.
    response.cookies.set(LOCALE_COOKIE, queryLocale, {
      maxAge: 60 * 60 * 24 * 365, path: "/", sameSite: "lax",
      secure: request.nextUrl.protocol === "https:",
    });
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  }

  // Untranslated article aliases redirect in next.config before proxy; other French aliases below are unchanged.
  if (french && !frenchChrome) {
    const url = request.nextUrl.clone();
    url.pathname = bare;
    return NextResponse.redirect(url, 301);
  }

  if (safeMethod && translated && !french && !request.cookies.has(LOCALE_COOKIE)
    && !BOT.test(request.headers.get("user-agent") ?? "")
    && localeFromAcceptLanguage(request.headers.get("accept-language")) === "fr") {
    const url = request.nextUrl.clone();
    url.pathname = localizedPath(bare, "fr");
    const response = NextResponse.redirect(url, 302);
    response.headers.set("Vary", "Accept-Language, Cookie, User-Agent");
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  }

  const requestHeaders = new Headers(request.headers);
  // Overwrite inbound hints: a cookie/header cannot change an URL's language.
  requestHeaders.set(PATHNAME_HEADER, pathname);
  requestHeaders.set(LOCALE_HEADER, french && frenchChrome ? "fr" : "en");
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  if (translated && !french) response.headers.append("Vary", "Accept-Language, Cookie, User-Agent");
  return response;
}

export const config = {
  matcher: ["/", "/fr/:path*", "/journal/:path*", "/legal", "/rendez-vous", "/sketch/:path*"],
};
