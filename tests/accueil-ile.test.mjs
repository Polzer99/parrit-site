import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { decodeNamedCharacterReference } from "decode-named-character-reference";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { loader } from "./helpers/site-v1-render.mjs";
import { visibleText } from "../scripts/brand-os-contracts.mjs";
import { generateHomeIslandModules } from "../scripts/generate-home-island-data.mjs";

const sourceSvg = readFileSync("docs/accueil-ile-2026-12-16/source/ile.svg", "utf8");
const sourcePaths = [...sourceSvg.matchAll(/\bd="([^"]*)"/g)].map(([, value]) => value);
const sourceTexts = JSON.parse(readFileSync("docs/accueil-ile-2026-12-16/textes.json", "utf8"));
const requiredAnchors = ["haut", "references", "partenaires", "team", "terrain", "in-the-field", "offres", "offers", "services", "technologies", "en-production", "in-production", "ce-qui-change", "what-changes", "parcours", "path", "mesures", "measurements", "contact", "reservation", "questions"];
const navigationMock = locale => ({
  "next/navigation": {
    usePathname: () => locale === "fr" ? "/fr" : "/",
    useSearchParams: () => new URLSearchParams(),
  },
});
const decodeHtml = html => html
  .replace(/&#x([0-9a-f]+);/gi, (_, value) => String.fromCodePoint(Number.parseInt(value, 16)))
  .replace(/&#(\d+);/g, (_, value) => String.fromCodePoint(Number(value)))
  .replace(/&([a-z]+);/gi, (entity, name) => decodeNamedCharacterReference(name) || entity);

const operationalCopyKeys = [
  "EQUIPES",
  "ETAGE1", "ETAGE2", "ETAGE3",
  "ETAPE1", "ETAPE2", "ETAPE3", "ETAPE4", "ETAPE5",
  "ILE0", "ILE1", "ILE2", "ILE3", "ILE4", "ILE5", "ILE6",
  "USAGE1", "USAGE2", "USAGE3", "USAGE5", "USAGE6", "USAGE7", "USAGE8", "USAGE9", "USAGE10",
];
const messagingTerms = /\b(?:messages?|courriels?|relances?|brouillons?|envois?|e-mails?|emails?|repl(?:y|ies)|drafts?|follow-ups?)\b/i;

const assertOperationsCopy = copy => {
  for (const key of operationalCopyKeys) {
    assert.doesNotMatch(copy[key].join(" "), messagingTerms, key);
  }
};

test("operational copy is not framed around messaging", () => {
  for (const locale of ["fr", "en"]) assertOperationsCopy(sourceTexts[locale]);
  assert.throws(
    () => assertOperationsCopy({ ...sourceTexts.fr, USAGE2: ["Pour chaque devis sans réponse, un courriel de relance est prêt."] }),
    /USAGE2/,
    "the guard rejects the previous messaging copy in memory",
  );
});

for (const locale of ["fr", "en"]) test(`the complete island mockup is server-rendered from canonical sources (${locale})`, () => {
  const calendars = [];
  const renderLoad = loader(locale, { ...navigationMock(locale), "./CalInline": { ParritCalInline: props => { calendars.push(props); return React.createElement("div", { "data-booking-mock": true }); } } });
  const RenderedSinglePage = renderLoad("src/system/components/SinglePage.tsx").SinglePage;
  const html = renderToStaticMarkup(React.createElement(RenderedSinglePage, { locale, contactQuery: "utm_campaign=field&utm_custom=one&utm_custom=two&source=old" }));
  const decoded = decodeHtml(html);
  const copy = sourceTexts[locale];

  assert.equal(Object.keys(copy).length, 85);
  assert.equal(sourcePaths.length, 227);
  for (const path of sourcePaths) assert.ok(decoded.includes(`d="${path}"`), path.slice(0, 80));
  for (const [key, values] of Object.entries(copy)) for (const value of values) {
    assert.ok(decoded.includes(value.replaceAll("*", "")), `${locale}.${key}: ${value}`);
  }

  assert.equal((html.match(/<section\b/g) ?? []).length, 12);
  assert.equal((html.match(/<article class="c[0-4]"/g) ?? []).length, 15);
  assert.equal((html.match(/<div class="client-static" hidden="">/g) ?? []).length, 1);
  assert.equal((html.match(/<details/g) ?? []).length, 8);
  assert.equal((html.match(/class="screen-line"/g) ?? []).length, 9);
  assert.equal((html.match(/<details open=""/g) ?? []).length, 1);
  const headingMarkup = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1];
  assert.ok(headingMarkup, "the island heading is server-rendered");
  assert.equal(decodeHtml(headingMarkup.replace(/<[^>]+>/g, "")), copy.H1.join(" ").replaceAll("*", ""));
  assert.match(html, locale === "fr" ? /les métiers de nos partenaires/ : /our partners’ professions/);
  const fallback = html.match(/<ul class="island-islets-fallback">([\s\S]*?)<\/ul>/)?.[1] ?? "";
  const fallbackNames = [...fallback.matchAll(/<strong>([^<]+)<\/strong>/g)].map(([, name]) => decodeHtml(name));
  assert.deepEqual(fallbackNames, [
    copy.NOM_CONSULTANTS[0], copy.NOM_DEVELOPPEURS[0], copy.NOM_INGENIEURS[0],
    copy.NOM_STUDIOS[0], copy.NOM_INTERVENANTS[0], copy.NOM_MARQUE[0],
    copy.NOM_EXPERTS[0], copy.NOM_CABINETS[0], copy.NOM_CHERCHEURS[0],
  ]);
  assert.doesNotMatch(fallback, /Courriels|Factures|Devis|Emails|Invoices|Quotes/);
  assert.match(html, /FAQPage/);
  assert.match(html, /data-booking-mock/);
  assert.equal(calendars.length, 1, "the real calendar mounts once");
  assert.equal(calendars[0].theme, "light");
  assert.equal(calendars[0].utmContentFollowsSource, true);
  assert.deepEqual(calendars[0].failureCopy, {
    emailLead: locale === "fr" ? "Vous pouvez aussi nous décrire votre situation par courriel." : "You can also describe your situation to us by email.",
    emailOpen: locale === "fr" ? "Ouvrir un courriel" : "Open an email",
  });
  assert.equal(calendars[0].bookingParams.utm_campaign, "field");
  assert.equal(calendars[0].bookingParams["metadata[source]"], "old");
  assert.equal(calendars[0].bookingParams.utm_content, "old");
  renderToStaticMarkup(React.createElement(RenderedSinglePage, { locale, contactQuery: "source=old&utm_content=campaign-card" }));
  assert.equal(calendars.length, 2);
  assert.equal(calendars[1].utmContentFollowsSource, false);
  assert.equal(calendars[1].bookingParams.utm_content, "campaign-card");
  assert.doesNotMatch(html, /Maquette :|9 h 30|11 h 00|QuickCapture|photos\/session|Tourcoing and Paris|Tourcoing et Paris/);
  for (const id of requiredAnchors) assert.equal((html.match(new RegExp(`id="${id}"`, "g")) ?? []).length, 1, id);
  for (const source of ["rdv-nav", "accueil-hero", "rdv-parcours", "rdv-fin"]) {
    const href = [...html.matchAll(/href="([^"]+)"/g)].map(match => decodeHtml(match[1])).find(value => new URL(value, "https://parrit.ai").searchParams.get("source") === source);
    assert.ok(href, source);
    const url = new URL(href, "https://parrit.ai");
    assert.equal(url.hash, "#contact");
    assert.deepEqual(url.searchParams.getAll("utm_custom"), ["one", "two"]);
  }
  assert.doesNotMatch(visibleText(html), /Paul Larmaraud|avec Paul|with Paul/i);
  assert.doesNotMatch(html, /Toyotomi|Hiolle|Carte Noire/i);
  assert.equal((html.match(/<div class="logo c[0-4](?: on)?"><span><img/g) ?? []).length, 5);
  assert.doesNotMatch(html, /class="[^"]*\bk\b/);
  assert.doesNotMatch(html, /<span class="word(?: island-accent-word)?"[^>]*><\/span>/);
});

test("generated island data is reproducible in memory and the client module owns cleanup", () => {
  const bookingModule = readFileSync("src/system/home-island-booking.generated.ts", "utf8");
  const textModule = readFileSync("src/system/home-island-texts.generated.ts", "utf8");
  const svgModule = readFileSync("src/system/home-island-svg.generated.ts", "utf8");
  const client = readFileSync("src/system/components/HomeIslandClient.tsx", "utf8");
  const generated = generateHomeIslandModules(sourceTexts, sourceSvg);
  assert.equal(bookingModule, generated.booking);
  assert.equal(textModule, generated.texts);
  assert.equal(svgModule, generated.svg);
  assert.match(textModule, /Generated from docs\/accueil-ile-2026-12-16\/textes\.json/);
  assert.match(bookingModule, /Generated from docs\/accueil-ile-2026-12-16\/textes\.json/);
  assert.match(svgModule, /Generated from docs\/accueil-ile-2026-12-16\/source\/ile\.svg/);
  assert.match(client, /export function monter\([\s\S]*?root: HTMLElement,[\s\S]*?copy: HomeIslandClientCopy,[\s\S]*?reduced: boolean,[\s\S]*?\): Cleanup/);
  assert.match(client, /return \(\) => \{[\s\S]*?cleanups\.reverse\(\)\.forEach\(\(cleanup\) => cleanup\(\)\);[\s\S]*?\}/);
  assert.doesNotMatch(client, /HOME_ISLAND_TEXTS|HOME_ISLAND_PATHS/);
  assert.doesNotMatch(client, /\bany\b/);
  assert.match(client, /--label-shift-x|boundActiveLabels/);
  assert.match(client, /ISLET_LABEL_SIDES/);
  assert.match(client, /visitorArrival/);
  const booking = readFileSync("src/system/booking.ts", "utf8");
  assert.match(booking, /home-island-booking\.generated/);
  assert.doesNotMatch(booking, /home-island-texts\.generated|HOME_ISLAND_TEXTS/);
});

test("desktop island framing reserves fixed screen pixels above and below the islets", () => {
  const { calculateDesktopIslandFrame } = loader("fr")("src/system/components/HomeIslandClient.tsx");
  const cases = [
    { svgWidth: 1280, svgHeight: 398, svgTop: 310, buttonBottom: 302, scale: 298 / 641 },
    { svgWidth: 1440, svgHeight: 531, svgTop: 357, buttonBottom: 349, scale: 431 / 641 },
    { svgWidth: 1920, svgHeight: 651, svgTop: 417, buttonBottom: 409, scale: 551 / 641 },
  ];
  for (const sample of cases) {
    const frame = calculateDesktopIslandFrame({
      ...sample,
      labelHeight: 26,
      topIslet: 143,
      bottomIslet: 784,
      contentLeft: 30,
      contentRight: 1124,
    });
    assert.ok(Math.abs(frame.scale - sample.scale) < 1e-12);
    const topLabel = sample.svgTop + (143 - frame.viewY) * frame.scale - 14 - 26;
    const bottomLabel = sample.svgTop + (784 - frame.viewY) * frame.scale + 14 + 26;
    assert.ok(topLabel - sample.buttonBottom >= 16 - 1e-9);
    assert.ok(sample.svgTop + sample.svgHeight - bottomLabel >= 12 - 1e-9);
  }
});

test("a marked passage colors every word, including a three-word middle", () => {
  const { splitMarkedWords } = loader("fr", navigationMock("fr"))("src/system/components/HomeIsland.tsx");
  const words = splitMarkedWords("Nous travaillons *dans vos locaux* aujourd’hui.");
  assert.deepEqual(words.map(({ value, marked }) => [value, marked]), [
    ["Nous", false],
    ["travaillons", false],
    ["dans", true],
    ["vos", true],
    ["locaux", true],
    ["aujourd’hui.", false],
  ]);
});

test("SVG label localization rejects active content and changes text nodes only", () => {
  const { assertSafeIslandSvg, localizeIslandSvg } = loader("fr")("src/system/home-island-svg.ts");
  const localized = localizeIslandSvg({ Rencontre: "Première rencontre" });
  assert.match(localized, />Première rencontre<\/text>/);
  assert.doesNotMatch(localized, />Rencontre<\/text>/);
  for (const payload of ["<script/>", "<path onclick='x'/>", "<foreignObject/>", "<a href='javascript:x'/>", "<use href='#x'/>"]) {
    assert.throws(() => assertSafeIslandSvg(payload), /Unsafe construct/);
  }
});

test("the accepted mockup CSS keeps scroll registers, sticky scenes and bounded light booking", () => {
  const css = readFileSync("src/system/single-page.css", "utf8");
  assert.match(css, /\.island-home\[data-r=sky\]\{background:var\(--home-sky\)/);
  assert.match(css, /\.island-home\[data-r=ink\]\{background:var\(--home-ink\)/);
  assert.match(css, /\.island-home\{[^}]*overflow-x:clip/);
  assert.doesNotMatch(css, /\.island-home\{[^}]*overflow:(?:hidden|clip)/);
  assert.match(css, /\.island-home \.fix>div\{position:sticky/);
  assert.doesNotMatch(css, /\.island-home \.island-server-copy/);
  assert.match(css, /@media\(scripting:none\)\{[\s\S]*?\.island-home \.island-islets-fallback\{position:static/);
  assert.doesNotMatch(css, /\.island-home\.js (?:\.fix|#clients|#etages|\.ring|\.island-islets-fallback)/);
  assert.match(css, /\.island-home \.ring article h3::first-letter\{text-transform:uppercase\}/);
  assert.match(css, /@media\(max-width:820px\)\{[\s\S]*?\.island-home \.nav \.languages\{display:none\}/);
  assert.doesNotMatch(css, /\.island-home \.btn\{/);
  assert.match(css, /\.island-home \[data-r=ink\] \.island-accent-word\{color:var\(--home-rose\)\}/);
  assert.match(css, /\.island-home #ile \.nom\[data-label-kind="islet"\] text\{fill:var\(--home-pale\);font-weight:600\}/);
  assert.match(css, /\.island-home #ile \.visitor-arrivals\{pointer-events:none\}/);
  assert.match(css, /\.island-home #ile \.visitor-sail\{fill:var\(--home-rose\)/);
  assert.match(css, /@media\(max-width:480px\)\{[\s\S]*?\.island-home \.mot h1 \.hero-title-line\{display:block;white-space:nowrap\}/);
  assert.match(css, /@media\(max-width:820px\)\{[\s\S]*?\.island-home \.pas\{position:static;flex:none;/);
  assert.match(css, /\.island-home #ile \.z\[role=button\]\{pointer-events:bounding-box;cursor:pointer\}/);
  assert.match(css, /\.island-home \.cal \.cal-embed-stage\{height:clamp\(570px,72svh,720px\);min-height:570px;max-height:720px;overflow:auto;background:var\(--home-white\);overflow-anchor:none\}/);
  assert.match(css, /\(scripting:enabled\) and \(max-height:619px\)/);
});

test("the public press register is typed, dated and newest-first", () => {
  const { HOME_PRESS } = loader("fr")("src/system/home-press.ts");
  assert.equal(HOME_PRESS.length, 9);
  assert.ok(HOME_PRESS.every(({ date, href }) => /^\d{4}-\d{2}-\d{2}$/.test(date) && /^https:\/\//.test(href)));
  assert.deepEqual(HOME_PRESS.map(item => item.date), [...HOME_PRESS.map(item => item.date)].sort().reverse());
  assert.match(HOME_PRESS.find(item => item.date === "2026-09-10")?.href ?? "", /\/donnees-ia\//);
  assert.ok(HOME_PRESS.every(item => item.medium.en));
});

test("home logos require a valid, readable and revocable publication agreement", () => {
  const load = loader("fr", navigationMock("fr"));
  const { publicationLogo, RESEARCH_PARTNER, SITE_EVIDENCE } = load("src/lib/registry/preuves.ts");
  const valid = { autorise: true, fichier: "/clients/laparra.png", source: "public/clients/laparra.png", accord: { qui: "Owner", date: "2026-10-27" } };
  assert.equal(publicationLogo(valid), valid.fichier);
  for (const patch of [
    { autorise: false }, { fichier: null }, { fichier: "//external/logo.svg" },
    { source: null }, { accord: null }, { accord: { qui: "", date: "2026-10-27" } },
    { accord: { qui: "Owner", date: "2026-02-30" } },
  ]) assert.equal(publicationLogo({ ...valid, ...patch }), null);
  assert.equal(publicationLogo(undefined), null);
  assert.equal(RESEARCH_PARTNER.logo.autorise, false);

  const SinglePage = load("src/system/components/SinglePage.tsx").SinglePage;
  const html = renderToStaticMarkup(React.createElement(SinglePage, { locale: "fr" }));
  const displayedLogos = [...html.matchAll(/<img[^>]+src="(\/clients\/[^\"]+)"[^>]+alt="([^\"]+)"/g)];
  assert.ok(displayedLogos.length > 0);
  for (const [, file, name] of displayedLogos) {
    const evidence = SITE_EVIDENCE.find(item => item.id === name);
    assert.ok(evidence?.logo?.accord, name);
    assert.equal(publicationLogo(evidence.logo), file);
    assert.ok(readFileSync(`public${file}`).length > 0, file);
  }

  const laparra = SITE_EVIDENCE.find(item => item.id === "Laparra");
  const logo = laparra.logo;
  try {
    laparra.logo = { ...logo, autorise: false };
    const revoked = renderToStaticMarkup(React.createElement(SinglePage, { locale: "fr" }));
    assert.doesNotMatch(revoked, /clients\/laparra\.png/);
  } finally {
    laparra.logo = logo;
  }
});

test("only still-authorized client evidence reaches the two home displays", () => {
  const load = loader("fr", navigationMock("fr"));
  const { SITE_EVIDENCE } = load("src/lib/registry/preuves.ts");
  const SinglePage = load("src/system/components/SinglePage.tsx").SinglePage;
  const original = SITE_EVIDENCE.map(item => item.permission_status);
  try {
    SITE_EVIDENCE.find(item => item.id === "Laparra").permission_status = "denied";
    const html = renderToStaticMarkup(React.createElement(SinglePage, { locale: "fr" }));
    assert.doesNotMatch(html, /Laparra|clients\/laparra\.png/);
    for (const name of ["Clevery", "Forexpert", "Joone", "SNCF"]) assert.match(html, new RegExp(name));
  } finally {
    SITE_EVIDENCE.forEach((item, index) => { item.permission_status = original[index]; });
  }
});
