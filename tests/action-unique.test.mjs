import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { loader, renderPage } from "./helpers/site-v1-render.mjs";
import { visibleText } from "../scripts/brand-os-contracts.mjs";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import sharp from "sharp";

// Décision de Paul du 08/11/2026, nuit : the form submits; every other
// home action books the same call. Content links retain their destinations.
for (const locale of ["fr", "en"]) {
  for (const route of ["", "/journal", "/journal/themes/ai-sprints", "/journal/what-is-parrit-ai", "/legal"]) test(`header ${route || "/"} booking label and attribution are present before JavaScript (${locale})`, () => {
    const home = locale === "fr" ? "/fr" : "/";
    const query = new URLSearchParams("utm_custom=header&source=old&source=older");
    const load = loader(locale, { "next/navigation": { usePathname: () => `${home === "/" ? "" : home}${route}` || "/", useSearchParams: () => query } });
    const { RevHeader } = load("src/system/components/RevHeader.tsx");
    const html = renderToStaticMarkup(createElement(RevHeader, { locale }));
    // Desktop and native mobile menu render the same logical action. CSS exposes
    // exactly one copy; the browser matrix verifies this with and without JS.
    const links = [...html.matchAll(/<a class="[^"]*rev-button[^"]*" href="([^"]+)"[^>]*>([^<]+)<\/a>/g)];
    assert.equal(links.length, 2);
    for (const [, href, label] of links) {
      const url = new URL(href.replaceAll("&amp;", "&"), "https://example.invalid");
      assert.equal(url.pathname, home);
      assert.equal(url.hash, "#contact");
      assert.deepEqual(url.searchParams.getAll("source"), ["rdv-nav"]);
      assert.equal(url.searchParams.get("utm_custom"), "header");
      assert.equal(label, locale === "fr" ? "Prendre rendez-vous" : "Book a call");
    }
    // Correctif 2 : navigation ghost explicitly approved, with no large connector.
    assert.equal((html.match(/class="[^"]*rev-button ghost"/g) ?? []).length, 2);
    assert.doesNotMatch(html, /data-connector=/);
  });

  test(`one home action, two crafts, six authorized references (${locale})`, async () => {
    const html = await renderPage(locale);
    const actions = [...html.matchAll(/<a class="([^"]*rev-button[^"]*)" href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)];
    const booking = actions.filter(([, , href]) => ["#contact", "#reservation"].includes(new URL(href, "https://example.invalid").hash));
    // Décision de Paul du 21/11/2026 au soir : le calculateur est supprimé. Repasse de conversion du 21/11/2026 (nuit) :
    // le bouton du contact part (le calendrier est l'action), un bouton arrive à la fin du parcours.
    assert.equal(booking.length, 2, "hero and path");
    for (const [i, [, classes, href, label]] of booking.entries()) {
      const url = new URL(href, "https://example.invalid");
      assert.match(classes, /\bexec\b/);
      assert.equal(visibleText(label).trim(), locale === "fr" ? "Prendre rendez-vous" : "Book a call");
      assert.equal(url.searchParams.get("source"), ["accueil-rendez-vous", "rdv-parcours"][i]);
      assert.equal(url.pathname, locale === "fr" ? "/fr" : "/");
      assert.equal(url.hash, "#contact");
      // Grand au héros, taille normale au parcours.
      assert.equal(/\blarge\b/.test(classes), i === 0);
      // 21/11/2026 (soir, décision 10) : le bouton principal porte toujours la flèche, au héros comme au parcours.
      assert.equal((label.match(/data-connector="VS-CONNECTOR"/g) ?? []).length, 1);
      assert.match(label, /aria-hidden="true" focusable="false"/);
    }
    assert.equal(actions.length, 3, "two booking actions and the Journal content link in main");
    assert.doesNotMatch(html, /source=intention-|href="#reservation"/);
    const offers = html.match(/<section id="(?:offres|offers)"[\s\S]*?<\/section>/)[0];
    assert.equal((offers.match(/<article /g) ?? []).length, 2);
    assert.equal((offers.match(/<li>/g) ?? []).length, 6);
    assert.doesNotMatch(offers, /<a\b|<button\b/);
    assert.doesNotMatch(visibleText(html), /Former mes équipes|Train my teams|Par où commencer|Where to start/);
    assert.ok(visibleText(html).includes(locale === "fr" ? "Chercheurs du MIT" : "MIT researchers"));
    assert.ok(visibleText(offers).includes(locale === "fr" ? "Pour les PME, les ETI et les grands groupes." : "For SMEs, mid-sized companies and large groups."));
    assert.doesNotMatch(visibleText(html).replace("We work with engineers, studios, consultants, trainers, consulting firms and researchers.", "").replace("The work then continues with the engineers, trainers and consultants your project needs.", ""), /\b(?:formations?|former|formons|forme|formateurs?|training|train|trains|trainers)\b|parler d'un projet|talk about a project|conseil et outils|[—–]|afin de/i);
    const refs = html.match(/<section id="references"[\s\S]*?<\/section>/)[0];
    const { PUBLIC_CLIENT_NAMES } = loader(locale)("src/system/public-clients.ts");
    assert.equal(PUBLIC_CLIENT_NAMES.length, 6);
    assert.doesNotMatch(PUBLIC_CLIENT_NAMES.join("|"), /Toyotomi Europe|Hiolle Technologies/i);
    assert.equal((refs.match(/data-evidence=/g) ?? []).length, 6);
    for (const name of PUBLIC_CLIENT_NAMES) assert.ok(refs.includes(`data-evidence="${name}"`), name);
    assert.doesNotMatch(html, /Toyotomi Europe|Hiolle Technologies/i);
    const { getSiteEvidence } = loader(locale)("src/lib/registry/preuves.ts");
    const homeClients = PUBLIC_CLIENT_NAMES.filter(name => getSiteEvidence(name, "home"));
    assert.deepEqual(homeClients, ["Laparra", "Clevery", "Forexpert", "Joone", "SNCF", "Carte Noire"]);
    for (const name of homeClients) assert.ok(refs.includes(`data-evidence="${name}"`), name);
    assert.doesNotMatch(refs, /toyotomi|hiolle/i);
  });

  test(`reassurance, accountability and initially open FAQ survive SSR (${locale})`, async () => {
    const html = await renderPage(locale);
    const fr = locale === "fr";
    const hero = html.match(/<section class="hero"[^>]*>[\s\S]*?<\/section>/)[0];
    assert.doesNotMatch(hero, /hero-reassurance|ontocap/);
    assert.doesNotMatch(visibleText(html), /assistant prépare|assistant prepares/);
    assert.doesNotMatch(html, /class="tag bo"/);
    assert.doesNotMatch(visibleText(html), /Tâche reprise|Task taken over/);
    assert.ok(visibleText(html).includes(fr
      ? "Nous travaillons avec des ingénieurs, des studios, des consultants, des intervenants, des cabinets de conseil et des chercheurs. Pour chaque projet, nous réunissons ceux dont le métier correspond à votre besoin."
      : "We work with engineers, studios, consultants, trainers, consulting firms and researchers. For each project, we bring together those whose expertise matches your need."));
    assert.doesNotMatch(html, /calc-card/);
    const details = [...html.matchAll(/<details([^>]*)><summary>(.*?)<\/summary><p>(.*?)<\/p><\/details>/g)];
    assert.equal(details.length, 6);
    assert.deepEqual(details.filter(([, attributes]) => /\bopen(?:=|\s|$)/.test(attributes)).map(([, , question]) => visibleText(question)), fr
      ? ["Que deviennent nos données ?", "Combien cela coûte-t-il ?"]
      : ["What happens to our data?", "How much does it cost?"]);
    const structured = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map(([, json]) => JSON.parse(json)).find(item => item["@type"] === "FAQPage");
    assert.deepEqual(structured.mainEntity.map(item => [item.name, item.acceptedAnswer.text]), details.map(([, , question, answer]) => [visibleText(question), visibleText(answer)]));
  });

  test(`booking link keeps UTM, native modified clicks and same-home form state (${locale})`, () => {
    const { AppointmentLink } = loader(locale)("src/system/components/AppointmentLink.tsx");
    const home = locale === "fr" ? "/fr" : "/";
    const link = AppointmentLink({ locale, placement: "hero", query: "utm_source=mail&source=old&source=older&utM=x&edge=a%26b" });
    const url = new URL(link.props.href, "https://example.invalid");
    assert.equal(url.pathname, home);
    assert.equal(url.hash, "#contact");
    assert.deepEqual(url.searchParams.getAll("source"), ["rdv-hero"]);
    assert.equal(url.searchParams.get("utm_source"), "mail");
    assert.equal(url.searchParams.get("edge"), "a&b");
    assert.ok(renderToStaticMarkup(createElement(AppointmentLink, { locale, placement: "bandeau" })).includes("source=rdv-bandeau"));
    const calls = [];
    const oldWindow = globalThis.window, oldDocument = globalThis.document;
    globalThis.window = { location: new URL(`${home}?utm_campaign=live&source=intention-formation-hero`, "https://example.invalid"), history: { pushState: (...args) => calls.push(["history", ...args]) }, matchMedia: () => ({ matches: true }) };
    globalThis.document = { getElementById: () => ({ scrollIntoView: arg => calls.push(["scroll", arg]), focus: arg => calls.push(["focus", arg]) }) };
    try {
      const event = { button: 0, preventDefault: () => calls.push(["prevent"]) };
      for (const flag of ["ctrlKey", "metaKey", "shiftKey", "altKey", "defaultPrevented"]) link.props.onClick({ ...event, [flag]: true });
      link.props.onClick({ ...event, button: 1 });
      assert.deepEqual(calls, []);
      link.props.onClick(event);
      assert.deepEqual(calls, [["prevent"], ["history", null, "", `${home}?utm_campaign=live&source=rdv-hero#contact`], ["scroll", { behavior: "instant", block: "start" }], ["focus", { preventScroll: true }]]);
    } finally { globalThis.window = oldWindow; globalThis.document = oldDocument; }
  });
}

test("new client permissions are independently dated, scoped and fail closed", () => {
  const { getSiteEvidence, evidencePublishable, publicationLogo } = loader("fr")("src/lib/registry/preuves.ts");
  for (const name of ["Carte Noire"]) {
    const evidence = getSiteEvidence(name, "home");
    assert.ok(evidence, name);
    assert.equal(evidence.last_verified, "2026-11-08");
    assert.match(evidence.evidence_source, /action-unique-et-wording/);
    assert.equal(evidence.permission_owner, "décision éditoriale du 27/10/2026");
    assert.equal(evidence.logo.accord.date, "2026-11-08");
    assert.ok(publicationLogo(evidence.logo));
    assert.equal(publicationLogo({ ...evidence.logo, autorise: false }), null);
    assert.equal(evidencePublishable({ ...evidence, permission_status: "denied" }, "home"), false);
    assert.equal(getSiteEvidence(name, "journal"), undefined);
  }
});

test("authorized new logo export keeps reviewed bytes, alpha masks and optical source height", async () => {
  const fixtures = JSON.parse(readFileSync("tests/fixtures/new-client-logos.json", "utf8"))
    .filter(asset => asset.file === "public/clients/carte-noire.png");
  assert.equal(fixtures.length, 1);
  const provenance = readFileSync("public/clients/SOURCES.md", "utf8");
  for (const asset of fixtures) {
    const bytes = readFileSync(asset.file);
    assert.equal(createHash("sha256").update(bytes).digest("hex"), asset.sha256);
    assert.ok(provenance.includes(asset.sourceSha256));
    assert.ok(provenance.includes(asset.sha256));
    const meta = await sharp(bytes).metadata();
    assert.equal(meta.width, asset.width);
    assert.equal(meta.height, 120);
    assert.equal(meta.hasAlpha, true);
    for (const key of ["exif", "xmp", "iptc", "icc"]) assert.equal(meta[key], undefined);
    const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    assert.equal(info.channels, 4);
    const alphas = new Set();
    for (let i = 0; i < data.length; i += 4) {
      assert.equal(data[i] + data[i + 1] + data[i + 2], 0, "black ink only");
      alphas.add(data[i + 3]);
    }
    assert.ok(alphas.has(0) && alphas.has(255), "transparent background and solid foreground");
  }
});

for (const locale of ["fr", "en"]) test(`path action preserves attribution and the French Journal integration (${locale})`, () => {
  const load = loader(locale);
  const { SinglePage } = load("src/system/components/SinglePage.tsx");
  const { getAllJournalEntrySummaries } = load("src/system/journal-data.ts");
  const entries = getAllJournalEntrySummaries(locale).filter(entry => !entry.noindex).slice(0, 3);
  const html = renderToStaticMarkup(createElement(SinglePage, { locale, contactQuery: "utm_campaign=a%26b&utm_custom=one&utm_custom=two&source=old", latestEntries: entries }));
  // Repasse de conversion du 21/11/2026 : le bloc de contact ne porte plus ni bouton, ni lien de courriel, ni image.
  const contact = html.match(/<section class="founder"[\s\S]*?<\/section>/)[0];
  assert.doesNotMatch(contact, /rev-button exec|href="mailto:|<img|<picture/);
  const path = html.match(/<section class="parcours"[\s\S]*?<\/section>/)[0];
  const href = path.match(/<a class="btn rev-button exec" href="([^"]+)"/)[1].replaceAll("&amp;", "&");
  const target = new URL(href, "https://example.invalid");
  assert.equal(target.pathname, locale === "fr" ? "/fr" : "/");
  assert.equal(target.hash, "#contact");
  assert.deepEqual(target.searchParams.getAll("source"), ["rdv-parcours"]);
  assert.deepEqual(target.searchParams.getAll("utm_custom"), ["one", "two"]);
  assert.equal(target.searchParams.get("utm_campaign"), "a&b");
  const measures = html.match(/<section[^>]*id="(?:mesures|measurements)"[\s\S]*?<\/section>/)[0];
  assert.doesNotMatch(measures, /Articles en anglais/);
  // 15/11 : seule la presse reste, avec le renvoi localisé vers le Journal.
  assert.ok(measures.includes(`href="${locale === "fr" ? "/fr" : ""}/journal"`));
});
