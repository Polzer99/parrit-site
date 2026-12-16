import assert from "node:assert/strict";
import { test } from "node:test";
import fs from "node:fs";
import { tmpdir } from "node:os";
import { spawnSync } from "node:child_process";
import path from "node:path";
import matter from "gray-matter";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { loader, renderPage } from "./helpers/site-v1-render.mjs";
import { visibleText } from "../scripts/brand-os-contracts.mjs";

const load = loader("en", { "server-only": {}, "node:fs": fs, "node:path": path, "gray-matter": matter });
const { avecSource } = load("src/lib/registry/cta.ts");
const { journalReadingMinutes } = load("src/system/journal-reading.ts");
const { getJournalThemes, JOURNAL_THEMES } = load("src/system/journal-themes.ts");
const journal = load("src/system/journal.ts");
const contactExpectation = JSON.parse(fs.readFileSync("tests/fixtures/contact-expectation.json", "utf8"));
const approvedContact = {
  fr: "Pendant les 15 minutes en visioconférence, vous présentez votre besoin. Nous vous indiquons ce qui est réalisable.",
  en: "During the 15-minute video call, you describe what you need. We tell you what is feasible.",
};
const supersededContact = {
  fr: "Vous décrivez un service ou un irritant, nous vous disons ce qui est faisable, et ce qui ne l'est pas.",
  en: "You describe a team or a pain point, we tell you what can be done, and what cannot.",
};

for (const locale of ["fr", "en"]) test(`contact copy matches correction 4 and rejects both superseded formulations (${locale})`, () => {
  assert.equal(contactExpectation[locale], approvedContact[locale]);
  // The shared suffix rejects both the original 30-minute and intermediate 15-minute copy.
  for (const root of ["src", "content/journal"]) {
    for (const relative of fs.readdirSync(root, { recursive: true }).filter(file => /\.(?:tsx?|mdx)$/.test(file))) {
      const file = path.join(root, relative);
      assert.ok(!fs.readFileSync(file, "utf8").includes(supersededContact[locale]), `${file}: superseded contact copy`);
    }
  }
});

test("avecSource keeps anchors after the query and replaces stale attribution without losing UTM", () => {
  for (const target of ["/#contact", "/fr#contact", "/fr?utm_source=mail&source=old&source=older#contact", "https://example.invalid/path?utm_content=a%26b#part?x"]) {
    const result = new URL(avecSource(target, "intention-formation-hero"), "https://example.invalid");
    const original = new URL(target, "https://example.invalid");
    assert.equal(result.pathname, original.pathname);
    assert.equal(result.hash, original.hash);
    assert.deepEqual(result.searchParams.getAll("source"), ["intention-formation-hero"]);
    for (const [key, value] of original.searchParams) if (key !== "source") assert.equal(result.searchParams.get(key), value);
  }
  for (const target of ["", "#capture", "mailto:hello@example.invalid"]) assert.equal(avecSource(target, "test"), target);
});

test("reading estimate counts article text, rounds minutes and ignores markup and destinations", () => {
  assert.equal(journalReadingMinutes(""), 1);
  assert.equal(journalReadingMinutes("word ".repeat(299)), 1);
  assert.equal(journalReadingMinutes("word ".repeat(300)), 2);
  assert.equal(journalReadingMinutes("word ".repeat(500)), 3);
  assert.equal(journalReadingMinutes("# Heading\n" + "[word](https://example.invalid/a-long-url) ".repeat(200)), 1);
  assert.equal(journalReadingMinutes("<!-- " + "hidden ".repeat(500) + " -->\nText"), 1);
  assert.equal(journalReadingMinutes("```ts\n" + "code ".repeat(400) + "\n```"), 2);
});

for (const locale of ["fr", "en"]) test(`Journal summaries derive reading time from the real article body, without changing its fields (${locale})`, () => {
  const entries = journal.getAllJournalEntries(locale);
  const summaries = journal.getAllJournalEntrySummaries(locale);
  assert.equal(summaries.length, entries.length);
  for (const [i, { content, ...entry }] of entries.entries()) {
    assert.deepEqual(summaries[i], { ...entry, readingMinutes: journalReadingMinutes(content) });
  }
  assert.equal(Object.keys(JOURNAL_THEMES).length, 4);
  assert.deepEqual(getJournalThemes("unclassified-article"), []);
  assert.equal(getJournalThemes("the-claim-a-green-pipeline-never-makes").length, 2);
});

for (const locale of ["fr", "en"]) {
  test(`SSR publishes the four island booking actions and five path steps (${locale})`, async () => {
    const html = await renderPage(locale);
    const home = locale === "fr" ? "/fr" : "/";
    const links = [...html.matchAll(/<a[^>]+href="([^"]*source=(?:rdv-|accueil-)[^"]+)"/g)]
      .map(([, href]) => new URL(href.replaceAll("&amp;", "&"), "https://example.invalid"));
    assert.deepEqual(links.map(url => url.searchParams.get("source")), ["rdv-nav", "accueil-hero", "rdv-parcours", "rdv-fin"]);
    for (const url of links) { assert.equal(url.pathname, home); assert.equal(url.hash, "#contact"); }
    const path = html.match(/<section id="chemin"[\s\S]*?<\/section>/)?.[0] ?? "";
    assert.equal((path.match(/<li style=/g) ?? []).length, 5);
    const { QuickCapture } = loader(locale)("src/system/components/QuickCapture.tsx");
    const form = renderToStaticMarkup(createElement(QuickCapture, { locale, variant: "contact" }));
    const note = form.match(/<button[^>]+>[\s\S]*?<\/button><\/div><p class="contact-expectation">([^<]+)<\/p>/);
    assert.ok(note, "contact explanation follows the submit button");
    assert.equal(visibleText(note[1]), contactExpectation[locale]);
    // Repasse de conversion du 21/11/2026 : l'intertitre, la phrase et le bouton du formulaire, sans promesse nouvelle
    // (le message de confirmation dit déjà que Parrit.ai répond par e-mail).
    const [formTitle, formLine, formButton] = locale === "fr"
      ? ["Aucun créneau ne vous convient ?", "Laissez votre adresse électronique. Nous vous répondons par courriel.", "Être recontacté"]
      : ["No time that suits you?", "Leave your email address. We reply by email.", "Request a reply"];
    assert.equal(visibleText(form.match(/<h3>([\s\S]*?)<\/h3>/)[1]).trim(), formTitle);
    assert.ok(visibleText(form).includes(formLine));
    assert.equal(visibleText(form.match(/<button[^>]*type="submit"[^>]*>([\s\S]*?)<\/button>/)[1]).trim(), formButton);
    assert.doesNotMatch(visibleText(form), /Vous préférez écrire|Demander un échange|Prefer to write|Request a conversation|proposons un autre moment|suggest another time/);
    assert.doesNotMatch(renderToStaticMarkup(createElement(QuickCapture, { locale })), /contact-expectation/);
  });

  test(`same-home click uses history, keeps URL attribution and respects reduced motion (${locale})`, () => {
    const { ContactIntentLink } = loader(locale)("src/system/components/ContactIntentLink.tsx");
    const home = locale === "fr" ? "/fr" : "/";
    const location = new URL(`${home}?utm_campaign=keep&source=old`, "https://example.invalid");
    const calls = [];
    const previousWindow = globalThis.window;
    const previousDocument = globalThis.document;
    globalThis.window = { location, history: { pushState: (...args) => calls.push(["history", ...args]) }, matchMedia: () => ({ matches: true }) };
    globalThis.document = { getElementById: () => ({ scrollIntoView: arg => calls.push(["scroll", arg]), focus: arg => calls.push(["focus", arg]) }) };
    try {
      const link = ContactIntentLink({ locale, intent: "formation", placement: "hero", children: "Train" });
      const event = { button: 0, preventDefault: () => calls.push(["prevent"]) };
      for (const flag of ["ctrlKey", "metaKey", "shiftKey", "altKey", "defaultPrevented"]) link.props.onClick({ ...event, [flag]: true });
      link.props.onClick({ ...event, button: 1 });
      assert.deepEqual(calls, []);
      link.props.onClick(event);
      assert.deepEqual(calls, [["prevent"], ["history", null, "", `${home}?utm_campaign=keep&source=intention-formation-hero#contact`], ["scroll", { behavior: "instant", block: "start" }], ["focus", { preventScroll: true }]]);
      calls.length = 0;
      location.pathname = "/journal";
      link.props.onClick(event);
      assert.deepEqual(calls, [], "other pages retain native navigation");
    } finally {
      globalThis.window = previousWindow;
      globalThis.document = previousDocument;
    }
  });

  test(`Journal index renders only registered themes and localized reading time (${locale})`, async () => {
    const frenchSlugs = new Set(fs.readdirSync("content/journal/fr").filter(file => file.endsWith(".mdx")).map(file => file.slice(0, -4)));
    const entries = journal.getAllJournalEntrySummaries(locale).filter(entry => locale !== "fr" || frenchSlugs.has(entry.slug));
    const page = loader(locale, { "@/system/journal": journal })("src/app/(rev01)/journal/page.tsx");
    const html = renderToStaticMarkup(await page.default());
    const rows = [...html.matchAll(/<li>([\s\S]*?)<\/li>/g)];
    assert.equal(rows.length, entries.length);
    for (const [i, { slug, title, description, noindex, readingMinutes }] of entries.entries()) {
      const row = rows[i][1];
      assert.equal((row.match(/<a /g) ?? []).length, 1);
      const contentLocale = locale === "fr" && !noindex ? "fr" : "en";
      assert.ok(row.includes(`href="${contentLocale === "fr" ? "/fr" : ""}/journal/${slug}"`));
      assert.ok(row.includes(`hrefLang="${contentLocale}"`));
      assert.ok(visibleText(row).includes(title));
      assert.ok(visibleText(row).includes(description));
      assert.ok(row.includes(`${readingMinutes} ${locale === "fr" ? "min de lecture" : "min read"}`));
      const themes = getJournalThemes(slug);
      assert.equal((row.match(/class="journal-entry-theme"/g) ?? []).length, themes.length);
      for (const theme of themes) assert.ok(row.includes(theme.label[locale]));
    }
  });
}

for (const locale of ["fr", "en"]) test(`incoming UTM survive in SSR links and modified-click destinations (${locale})`, async () => {
  const home = locale === "fr" ? "/fr" : "/";
  const page = loader(locale)("src/app/(rev01)/page.tsx");
  const html = renderToStaticMarkup(await page.default({ searchParams: Promise.resolve({ utm_campaign: "campaign & test", utm_custom: "custom", source: "old" }) }));
  const intents = [...html.matchAll(/href="([^"]*source=(?:rdv-|accueil-)[^"]+)"/g)];
  // 21/11/2026 au soir : le calculateur et son bouton sont supprimés ; nuit : le bouton du contact laisse la place à celui du parcours.
  assert.equal(intents.length, 4);
  assert.deepEqual(intents.map(([, href]) => new URL(href.replaceAll("&amp;", "&"), "https://example.invalid").searchParams.get("source")), ["rdv-nav", "accueil-hero", "rdv-parcours", "rdv-fin"]);
  for (const [, href] of intents) {
    const url = new URL(href.replaceAll("&amp;", "&"), "https://example.invalid");
    assert.equal(url.pathname, home);
    assert.equal(url.hash, "#contact");
    assert.equal(url.searchParams.get("utm_campaign"), "campaign & test");
    assert.equal(url.searchParams.get("utm_custom"), "custom");
    assert.equal(url.searchParams.getAll("source").length, 1);
  }
});

for (const locale of ["fr", "en"]) test(`claims gate accepts 15 minutes and rejects stale durations everywhere (${locale})`, t => {
  const root = fs.mkdtempSync(path.join(tmpdir(), "contact-claims-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const directory of ["src/system/components", "scripts", "content/journal", "public"]) fs.mkdirSync(path.join(root, directory), { recursive: true });
  for (const file of ["public/llms.txt", "site.config.ts", "TRUTH.md"]) fs.writeFileSync(path.join(root, file), "");
  const text = contactExpectation[locale];
  const check = () => spawnSync(process.execPath, [path.resolve("scripts/false-claims-check.mjs")], { cwd: root, encoding: "utf8", timeout: 10_000 });
  for (const relativeFile of ["src/system/components/QuickCapture.tsx", "src/system/copy.ts"]) {
    const file = path.join(root, relativeFile);
    fs.writeFileSync(file, `const note = ${JSON.stringify(text)};`);
    const allowed = check();
    assert.equal(allowed.status, 0, allowed.stderr);
    // Both the original paragraph and a wrong duration in the current copy must fail.
    const former = `${locale === "fr" ? "30 minutes en visio." : "30 minutes by video call."} ${supersededContact[locale]}`;
    for (const stale of [former, text.replace(/15([ -])minute/, "30$1minute"), text + " Free booking in 30 minutes."]) {
      fs.writeFileSync(file, `const note = ${JSON.stringify(stale)};`);
      const rejected = check();
      assert.equal(rejected.status, 1, rejected.stderr);
      assert.ok(rejected.stderr.includes(relativeFile), rejected.stderr);
      assert.match(rejected.stderr, /call duration/);
    }
    fs.unlinkSync(file);
  }
});
