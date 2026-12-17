import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { loader, renderPage } from "./helpers/site-v1-render.mjs";
import { visibleText } from "../scripts/brand-os-contracts.mjs";
import { assertNoHomeIslandPrice, withoutHomeIslandOfferExceptions } from "./helpers/home-island-copy.mjs";

const themes = ["harness-engineering", "ai-sprints", "integration-developpement", "conseil-transformation"];
const forbiddenFr = /ontologie|objets reliés|sources de logique|systèmes d'action|agnostiques|harness|back-office|raffinons/i;
const forbiddenEn = /ontology|linked objects|logic sources|systems of action|technology-agnostic|harness engineering/i;
const sourceTexts = JSON.parse(readFileSync("docs/accueil-ile-2026-12-16/textes.json", "utf8"));

// Exact copy is the product contract for the decision of 08/11/2026.
for (const locale of ["fr", "en"]) test(`hero headline and descriptive subtitle are localized in SSR (${locale})`, async () => {
  const html = await renderPage(locale);
  const { HOME_ISLAND_TEXTS } = loader(locale)("src/system/home-island-texts.generated.ts");
  const copy = HOME_ISLAND_TEXTS[locale];
  assert.equal((html.match(/<h1\b/g) ?? []).length, 1);
  assert.equal(html.match(/<h1[^>]*aria-label="([^"]+)"/)?.[1], copy.H1.join(" ").replaceAll("*", ""));
  const withoutHeading = html.replace(/<h1\b[\s\S]*?<\/h1>/, "");
  if (locale === "fr") assert.doesNotMatch(visibleText(withoutHeading), /matière première/i);
  assert.ok(html.includes(`aria-label="${copy.LIGNE[0].replaceAll("*", "")}"`));
  const action = html.match(/<section class="hero"[\s\S]*?<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/);
  const url = new URL(action?.[1].replaceAll("&amp;", "&"), "https://example.invalid");
  assert.equal(url.pathname, locale === "fr" ? "/fr" : "/");
  assert.equal(url.searchParams.get("source"), "accueil-hero");
  assert.equal(url.hash, "#contact");
  assert.equal(visibleText(action?.[2] ?? "").trim(), copy.BOUTON[0]);
});

for (const locale of ["fr", "en"]) test(`home copy is understandable, complete in SSR and preserves human approval (${locale})`, async () => {
  const html = await renderPage(locale);
  const { HOME_ISLAND_TEXTS } = loader(locale)("src/system/home-island-texts.generated.ts");
  const copy = HOME_ISLAND_TEXTS[locale];
  assert.ok(html.includes(`aria-label="${copy.EQUIPES[1].replaceAll("*", "")}"`));
  assert.ok(html.includes(`aria-label="${copy.CIBLE[0].replaceAll("*", "")}"`));
  assert.ok(html.includes(`aria-label="${copy.TERRAIN[0].replaceAll("*", "")}"`));
  assert.doesNotMatch(html, /calc-card|founder-portrait|session-photo/);
  const text = visibleText(html);
  assertNoHomeIslandPrice(text, copy, `${locale} home`);
  const guarded = withoutHomeIslandOfferExceptions(text, copy);
  assert.doesNotMatch(guarded, /(?:\d\s*(?:€|\$|EUR|USD)|(?:€|\$)\s*\d)/i, `${locale} home: no amount`);
  assert.doesNotMatch(guarded, /—/, `${locale} home: no em dash`);
});

test("the home price gate rejects an unlisted in-memory price", () => {
  const copy = structuredClone(sourceTexts.fr);
  copy.LIGNE.push("Prix public : 99 €.");
  const rendered = Object.values(copy).flat().map(value => value.replaceAll("*", "")).join(" ");
  assert.throws(() => assertNoHomeIslandPrice(rendered, copy, "adversarial home"), /no euro price/);
});

for (const locale of ["fr", "en"]) test(`home metadata and Organization/Person JSON-LD follow the requested locale (${locale})`, async () => {
  const load = loader(locale);
  const metadata = await load("src/app/(rev01)/page.tsx").generateMetadata();
  assert.equal(metadata.title.absolute, locale === "fr" ? "Parrit.ai · Logiciels sur mesure et agents d'IA pour les PME" : "Parrit.ai · Bespoke software and AI agents for SMEs");
  assert.equal(metadata.description, locale === "fr" ? "Nous construisons pour les PME des logiciels sur mesure et des agents d’IA reliés à vos outils." : "We build bespoke software and AI agents for SMEs, connecting them to the tools you already use.");
  assert.doesNotMatch(`${metadata.title.absolute} ${metadata.description}`, /Tourcoing|Paris|Lille/);
  assert.equal(metadata.openGraph.title, metadata.title.absolute);
  assert.equal(metadata.openGraph.description, metadata.description);
  assert.equal(metadata.alternates.canonical, locale === "fr" ? "/fr" : "/");
  const layout = loader(locale, {
    "@/system/components": { AnalyticsInit: () => null, RevHeader: () => null, RevFooter: () => null },
  })(locale === "fr" ? "src/app/(fr)/fr/layout.tsx" : "src/app/(rev01)/layout.tsx");
  const html = renderToStaticMarkup(await layout.default({ children: createElement("main") })) + await renderPage(locale);
  const graphs = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map(match => JSON.parse(match[1]));
  const organization = graphs.find(item => item["@type"] === "Organization");
  const founder = graphs.find(item => item["@type"] === "Person");
  assert.ok(organization);
  assert.ok(founder);
  assert.equal(organization["@context"], "https://schema.org");
  assert.equal(founder.worksFor["@id"], organization["@id"]);
  assert.match(organization.description, locale === "fr" ? /équipes.*IA.*logiciels/ : /teams.*AI.*software/);
  assert.equal(founder.jobTitle, locale === "fr" ? "Fondateur" : "Founder");
  // An unconfirmed company profile must not be invented or replaced by a personal one.
  assert.deepEqual(organization.sameAs, []);
});

for (const locale of ["fr", "en"]) test(`shared footer links to six existing destinations plus the language switch (${locale})`, () => {
  for (const pathname of [locale === "fr" ? "/fr" : "/", locale === "fr" ? "/fr/journal" : "/journal", "/journal/agent-ia-entreprise"]) {
    const load = loader(locale, { "next/navigation": { usePathname: () => pathname, useSearchParams: () => new URLSearchParams() } });
    const { RevFooter } = load("src/system/components/RevFooter.tsx");
    const html = renderToStaticMarkup(createElement(RevFooter, { locale }));
    const links = [...html.matchAll(/<a href="([^"]+)"/g)].map(match => match[1]);
    assert.equal(links.length, 7);
    const prefix = locale === "fr" ? "/fr" : "";
    assert.deepEqual(links.slice(0, 6), [...["conseil-transformation", "ai-sprints", "integration-developpement", "harness-engineering"].map(slug => `${prefix}/journal/themes/${slug}`), `${prefix}/journal`, `${prefix}/legal`]);
    assert.doesNotMatch(visibleText(html), locale === "fr" ? forbiddenFr : forbiddenEn);
  }
});

test("French theme introductions use plain language while their addresses and sitemap alternates stay stable", async () => {
  const load = loader("fr", {
    "next/navigation": { notFound: () => { throw new Error("unexpected missing theme"); } },
    "@/system/journal": { getAllJournalEntrySummaries: () => [] },
  });
  const route = load("src/app/(rev01)/journal/themes/[theme]/page.tsx");
  for (const theme of themes) {
    const props = { params: Promise.resolve({ theme }) };
    const metadata = await route.generateMetadata(props);
    const html = renderToStaticMarkup(await route.default(props));
    const intro = visibleText(html.match(/<header[\s\S]*?<\/header>/)?.[0] ?? "");
    assert.ok(intro.length > 40);
    assert.doesNotMatch(intro + metadata.title.absolute, /harness|orchestrer|adoption|engineering|système supervisé/i);
    assert.ok(metadata.title.absolute.includes(visibleText(html.match(/<h1>(.*?)<\/h1>/)?.[1] ?? "").replace(/\.$/, "")));
    assert.equal(metadata.alternates.canonical, `/fr/journal/themes/${theme}`);
  }
  const sitemap = load("src/app/sitemap.ts").default();
  for (const path of ["/", ...themes.map(theme => `/journal/themes/${theme}`)]) {
    for (const locale of ["fr", "en"]) {
      const localized = locale === "fr" ? `/fr${path === "/" ? "" : path}` : path;
      const entry = sitemap.find(item => item.url === `https://parrit.ai${localized}`);
      assert.ok(entry, localized);
      assert.equal(entry.alternates.languages[locale], entry.url);
      // 21/11: the themes were rewritten (JOURNAL_THEMES_LAST_MODIFIED) and the home sections changed (sitemap date amended).
      assert.equal(entry.lastModified, "2026-11-21");
    }
  }
  assert.equal(sitemap.filter(item => new URL(item.url).pathname.startsWith("/fr")).length, 7);
});

test("llms.txt is reproducible, bilingual and describes only current sections and routes", () => {
  const before = readFileSync("public/llms.txt", "utf8");
  execFileSync(process.execPath, ["scripts/generate-llms.mjs"], { stdio: "pipe" });
  assert.equal(readFileSync("public/llms.txt", "utf8"), before);
  assert.match(before, /## Français/);
  assert.match(before, /## English/);
  // 08/11: the order now uses the actual headings, and the Journal metadata is
  // included verbatim. Retired home concepts stay forbidden in the home copy;
  // a historical article may discuss architecture. Exact order/labels and all
  // article metadata are checked against their rendered sources in llms-articles.
  for (const [heading, prefix] of [["Français", "Dans l'ordre :"], ["English", "In order:"]]) {
    const section = before.split(`## ${heading}`)[1].split("\n## ")[0];
    const home = section.split("### FAQ")[0];
    assert.doesNotMatch(home, /how data travels|architecture|agents in production|ontolog|manufacture|#safeguards/i);
    assert.ok(home.includes(prefix), heading);
  }
  for (const slug of themes) for (const prefix of ["", "/fr"]) assert.ok(before.includes(`https://parrit.ai${prefix}/journal/themes/${slug}`));
});
