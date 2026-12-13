import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";

const require = createRequire(import.meta.url);
function load(file, globals = {}, mocks = {}) {
  const source = readFileSync(file, "utf8");
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const loaded = { exports: {} };
  runInNewContext(compiled, {
    module: loaded, exports: loaded.exports, URL, URLSearchParams, Date,
    fetch: () => { throw new Error("Network forbidden"); },
    require: (id) => {
      if (Object.hasOwn(mocks, id)) return mocks[id];
      if (id.endsWith(".css")) return {};
      if (["@/system/locale", "@/lib/registry/cta"].includes(id)) return load(`src/${id.slice(2)}.ts`, globals, mocks);
      if (id === "./journal-translations.ts") return load("src/system/journal-translations.ts", globals, mocks);
      if (id.startsWith("@/")) throw new Error(`Missing mock: ${id}`);
      return require(id);
    },
    ...globals,
  });
  return loaded.exports;
}
function browser(search = "?utm_source=arrival&utm_campaign=launch") {
  const deny = () => { throw new Error("Browser storage forbidden"); };
  const location = { href: `https://parrit.ai/fr${search}`, origin: "https://parrit.ai", search, pathname: "/fr" };
  const window = { location };
  const document = { referrer: "https://example.org/article" };
  for (const key of ["localStorage", "sessionStorage"]) Object.defineProperty(window, key, { get: deny });
  Object.defineProperty(document, "cookie", { get: deny, set: deny });
  return { window, document, location };
}

test("attribution captures arrival once, survives client navigation, never touches storage", () => {
  const globals = browser();
  const api = load("src/lib/attribution.ts", globals);
  const first = api.getAttribution(); // before AnalyticsInit's effect
  assert.equal(first.first_touch_utm_source, "arrival");
  assert.equal(first.first_touch_referrer, "https://example.org/article");
  globals.window.location = { search: "?utm_source=later", pathname: "/commission" };
  api.captureTouch();
  const next = api.getAttribution();
  assert.equal(next.first_touch_landing_page, "/fr");
  assert.equal(next.first_touch_timestamp, first.first_touch_timestamp);
  assert.equal(next.last_touch_utm_source, "arrival");
  assert.equal(next.utm_source, "later");
  assert.equal(api.getFirstTouchOnly().first_touch_utm_source, "arrival");
});
test("fresh document loses prior attribution; SSR and direct visits remain safe", () => {
  const ssr = load("src/lib/attribution.ts");
  ssr.captureTouch();
  assert.equal(Object.keys(ssr.getAttribution()).length, 0);
  assert.equal(Object.keys(ssr.getFirstTouchOnly()).length, 0);
  const globals = browser("");
  globals.document.referrer = "";
  const direct = load("src/lib/attribution.ts", globals).getAttribution();
  assert.equal(direct.first_touch_utm_source, undefined);
  assert.equal(direct.first_touch_referrer, undefined);
  assert.equal(direct.first_touch_landing_page, "/fr");
});
test("attribution source forbids persistent browser storage, including future additions", () => {
  assert.doesNotMatch(readFileSync("src/lib/attribution.ts", "utf8"), /localStorage|sessionStorage|cookie/i);
});
test("track is harmless without a PostHog client", () => {
  const { track } = load("src/lib/analytics.ts", browser(), {
    "@/lib/attribution": { getAttribution: () => { throw new Error("Should not be called"); } },
  });
  assert.doesNotThrow(() => track("form_completed"));
});
test("track keeps only the referrer origin and normalizes a failed-form reason", () => {
  const globals = browser();
  const captures = [];
  globals.window.posthog = { capture: (name, properties) => captures.push({ name, properties }) };
  const { track } = load("src/lib/analytics.ts", globals, {
    "@/lib/attribution": { getAttribution: () => ({ first_touch_referrer: "https://example.org/article", last_touch_referrer: "https://example.org/article" }) },
  });
  track("form_failed", { form: "quick-capture", reason: "The server included visitor@example.com" });
  assert.equal(captures.length, 1);
  assert.equal(captures[0].properties.first_touch_referrer, "https://example.org");
  assert.equal(captures[0].properties.last_touch_referrer, "https://example.org");
  assert.equal(captures[0].properties.reason, "autre");
  assert.doesNotMatch(JSON.stringify(captures[0].properties), /article|@example/);
});

test("track omits malformed UTM attribution values", () => {
  const globals = browser();
  const captures = [];
  globals.window.posthog = { capture: (name, properties) => captures.push({ name, properties }) };
  const { track } = load("src/lib/analytics.ts", globals, {
    "@/lib/attribution": { getAttribution: () => ({
      utm_source: "partner.1",
      first_touch_utm_campaign: "launch-2026",
      last_touch_utm_medium: "email_newsletter",
      utm_content: "reader@example.test",
      first_touch_utm_term: "too long ".repeat(20),
      last_touch_utm_source: "contains/slash",
    }) },
  });
  track("form_completed");
  assert.deepEqual(JSON.parse(JSON.stringify(captures[0].properties)), {
    utm_source: "partner.1",
    first_touch_utm_campaign: "launch-2026",
    last_touch_utm_medium: "email_newsletter",
    page: "/fr",
    lang: "fr",
  });
});

test("sanitizeBookingSource accepts only the booking source contract", () => {
  const { sanitizeBookingSource } = load("src/lib/analytics.ts", {}, {
    "@/lib/attribution": { getAttribution: () => ({}) },
  });
  assert.equal(sanitizeBookingSource("accueil-rendez-vous"), "accueil-rendez-vous");
  for (const value of ["UPPERCASE", "contains/slash", "x".repeat(81), null, undefined]) {
    assert.equal(sanitizeBookingSource(value), "inconnue");
  }
});

function executePostHogSnippet({ hostname = "parrit.ai", pathname = "/", dnt = false, gpc = false, windowDnt = "0" } = {}) {
  const inserted = [];
  const firstScript = { parentNode: { insertBefore: script => inserted.push(script) } };
  const document = {
    createElement: () => ({}),
    getElementsByTagName: () => [firstScript],
  };
  const sandbox = { document, location: { hostname, pathname, href: `https://${hostname}${pathname}` }, navigator: { doNotTrack: dnt ? "1" : "0", globalPrivacyControl: gpc }, doNotTrack: windowDnt, URL, URLSearchParams };
  sandbox.window = sandbox;
  const { POSTHOG_SNIPPET } = load("src/system/pages/layout.tsx", sandbox, {
    "@/system/components": { AnalyticsInit: () => null, RevHeader: () => null, RevFooter: () => null },
    "@/system/jsonld": { organizationJsonLd: () => ({}) },
    "@/system/locale": {},
  });
  runInNewContext(POSTHOG_SNIPPET, sandbox);
  return { inserted, sandbox };
}

test("PostHog snippet is inert off the public domain, in sketches and with privacy controls", () => {
  for (const settings of [{ hostname: "localhost" }, { hostname: "parrit.ai.evil.com" }, { hostname: "evil-parrit.ai" }, { pathname: "/sketch/x" }, { dnt: true }, { gpc: true }, { windowDnt: "1" }]) {
    assert.equal(executePostHogSnippet(settings).inserted.length, 0);
  }
  assert.equal(executePostHogSnippet({ hostname: "www.parrit.ai" }).inserted.length, 1);
});
test("PostHog snippet requests only its EU asset on parrit.ai and uses cookieless safeguards", () => {
  const { inserted, sandbox } = executePostHogSnippet();
  assert.equal(inserted.length, 1);
  assert.match(inserted[0].src, /^https:\/\/eu-assets\.i\.posthog\.com\/static\/array\.js$/);
  const [, options] = sandbox.posthog._i[0];
  assert.deepEqual(Object.fromEntries(["api_host", "defaults", "cookieless_mode", "person_profiles", "respect_dnt", "autocapture", "capture_pageview", "capture_pageleave"].map(key => [key, options[key]])), {
    api_host: "https://eu.i.posthog.com", defaults: "2026-01-30", cookieless_mode: "always", person_profiles: "never",
    respect_dnt: true, autocapture: false, capture_pageview: "history_change", capture_pageleave: true,
  });
  assert.equal(options.disable_session_recording, true);
  assert.equal(options.enable_recording_console_log, false);
  assert.equal(options.capture_heatmaps, false);
  assert.equal(options.capture_dead_clicks, false);
  assert.equal(options.rageclick, false);
  assert.equal(options.capture_exceptions, false);
  assert.equal(options.capture_performance, false);
  assert.equal(options.disable_surveys, true);
  assert.equal(options.advanced_disable_flags, true);
  assert.equal(options.disable_external_dependency_loading, true);
  const event = { properties: { $current_url: "https://parrit.ai/?utm_content=reader%40example.test&utm_source=ok", utm_content: "reader@example.test", $initial_utm_source: "reader@example.test", $referrer: "https://example.org/?utm_source=partner&private=value#private", $initial_referring_domain: "https://search.example/?q=private#private", $session_entry_url: "https://parrit.ai/journal?utm_source=reader&email=reader%40example.test#private" } };
  assert.equal(options.before_send(event), event);
  assert.equal(event.properties.$current_url, "https://parrit.ai/?utm_source=ok");
  assert.equal("utm_content" in event.properties, false);
  assert.equal("$initial_utm_source" in event.properties, false);
  assert.equal(event.properties.$referrer, "https://example.org/?utm_source=partner");
  assert.equal(event.properties.$initial_referring_domain, "https://search.example/");
  assert.equal(event.properties.$session_entry_url, "https://parrit.ai/journal?utm_source=reader");
  sandbox.location.pathname = "/sketch/private";
  assert.equal(options.before_send({ properties: {} }), null);
});
test("PostHog before_send fails closed when a URL cannot be sanitized", () => {
  const { sandbox } = executePostHogSnippet();
  const [, options] = sandbox.posthog._i[0];
  const event = { properties: { $current_url: "https://[not-a-valid-host", $referrer: "https://[also-invalid" } };
  assert.equal(options.before_send(event), event);
  assert.equal("$current_url" in event.properties, false);
  assert.equal("$referrer" in event.properties, false);
});
test("PostHog before_send preserves non-URL provenance values while filtering URLs", () => {
  const { sandbox } = executePostHogSnippet();
  const [, options] = sandbox.posthog._i[0];
  const event = { properties: {
    $current_url: "https://parrit.ai/?source=campaign&utm_medium=email&email=reader%40example.test",
    $referrer: "$direct",
    $initial_referring_domain: "search.example",
    $initial_pathname: "/offres",
  } };
  assert.equal(options.before_send(event), event);
  assert.equal(event.properties.$current_url, "https://parrit.ai/?source=campaign&utm_medium=email");
  assert.equal(event.properties.$referrer, "$direct");
  assert.equal(event.properties.$initial_referring_domain, "search.example");
  assert.equal(event.properties.$initial_pathname, "/offres");
});
test("bookingLink excludes an external contact fragment", () => {
  const globals = browser();
  const { bookingLink } = load("src/system/components/AnalyticsInit.tsx", globals, {
    react: { useEffect: () => {} },
    "@/lib/attribution": { captureTouch: () => {} },
    "@/lib/analytics": { sanitizeBookingSource: () => "inconnue", track: () => {} },
  });
  assert.equal(bookingLink({ href: "https://other-site.example/#contact" }), null);
  assert.equal(bookingLink({ href: "https://parrit.ai/#contact" }).origin, "https://parrit.ai");
});
test("bookingLink accepts the parrit.ai host pair for contact fragments", () => {
  const globals = browser();
  globals.location.href = "https://www.parrit.ai/fr";
  globals.location.origin = "https://www.parrit.ai";
  globals.window.location = globals.location;
  const { bookingLink } = load("src/system/components/AnalyticsInit.tsx", globals, {
    react: { useEffect: () => {} },
    "@/lib/attribution": { captureTouch: () => {} },
    "@/lib/analytics": { sanitizeBookingSource: () => "inconnue", track: () => {} },
  });
  assert.equal(bookingLink({ href: "https://parrit.ai/#contact" }).hostname, "parrit.ai");
  assert.equal(bookingLink({ href: "https://other-site.example/#contact" }), null);
});
for (const locale of ["en", "fr"]) {
  test(`legal page discloses Cloudflare and PostHog measurement and processors (${locale})`, async () => {
    const { default: LegalPage } = load("src/system/pages/legal.tsx", {}, {
      "@/lib/server/locale": { getLocale: async () => locale },
      "@/system/components": { K: ({ children }) => children, RegistryLine: () => null },
      "@/system/locale": {},
    });
    const html = renderToStaticMarkup(await LegalPage());
    const paragraphs = [...html.matchAll(/<p>([\s\S]*?)<\/p>/g)].map((match) => match[1]);
    const disclosures = paragraphs.filter((text) => /Cloudflare/.test(text) && /PostHog/.test(text) && /cookie/.test(text));
    assert.equal(disclosures.length, 1, "unique measurement disclosure");
    const [measurement] = disclosures;
    assert.match(measurement, /(?:ni|aucun|no) cookies?\b/);
    assert.match(measurement, /(?:ni|no)[^.]*stockage|no[^.]*storage/);
    assert.match(measurement, /agrégées|aggregated/);
    assert.match(measurement, /intérêt légitime|legitimate interest/);
    assert.match(measurement, /Union européenne|European Union/);
    assert.ok(paragraphs.some((text) => ["Vercel", "Cloudflare", "PostHog", "Supabase"].every((vendor) => text.includes(vendor))));
    assert.doesNotMatch(html, /ne mesure plus l(?:’|'|&#x27;|&#39;)audience|no longer measures/i);
  });
  test(`actual layout renders the guarded PostHog script and JSON-LD (${locale})`, async () => {
    const { default: Layout } = load("src/system/pages/layout.tsx", {}, {
      "@/lib/server/locale": { getLocale: async () => locale },
      "@/system/components": { AnalyticsInit: () => null, RevHeader: () => null, RevFooter: () => null },
      "@/system/jsonld": { organizationJsonLd: () => ({ "@type": "Organization" }) },
      "@/system/locale": {},
    });
    const html = renderToStaticMarkup(await Layout({ children: "Page", locale }));
    assert.match(html, /posthog/i);
    assert.match(html, /cookieless_mode/);
    assert.match(html, /application\/ld\+json/);
    assert.match(html, new RegExp(`lang="${locale}"`));
  });
}
test("public claim corrections stay absent from pages, articles and generated feed", () => {
  for (const file of ["src/app/(rev01)/page.tsx", "scripts/generate-llms.mjs", "public/llms.txt", "content/journal/what-is-a-company-operating-system.mdx", "content/journal/what-is-parrit-ai.mdx"]) {
    assert.doesNotMatch(readFileSync(file, "utf8"), /depuis trois ans|three years|certified to|200\+? signals|5–10K|2\.5 months|Two to four weeks|Deux à quatre semaines|ATA 1926|Qualiopi|maintenance and evolution/i, file);
  }
});
