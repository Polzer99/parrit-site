import assert from "node:assert/strict";
import { test } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import { loader, renderPage } from "./helpers/site-v1-render.mjs";
import { visibleText } from "../scripts/brand-os-contracts.mjs";

// Décision de Paul du 21/11/2026 : check the rendered result, including headings
// assembled from fragments. The loader forbids unmocked external dependencies.
const text = html => visibleText(html).replace(/\s+/g, " ").trim();
for (const locale of ["fr", "en"]) {
  test(`island contact keeps the approved heading and calendar only (${locale})`, async () => {
    const html = await renderPage(locale);
    const copy = loader(locale)("src/system/home-island-texts.generated.ts").HOME_ISLAND_TEXTS[locale];
    const contact = html.match(/<section id="contact" class="rdv"[\s\S]*?<\/section>/)[0];
    const heading = contact.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/)[1];
    assert.equal(text(heading), copy.RDV[0].replaceAll("*", ""));
    assert.match(contact, /data-booking-mock/);
    assert.match(contact, /id="reservation"/);
    assert.doesNotMatch(contact, /<form|<img|<picture|href="mailto:|QuickCapture|founder|Paul Larmaraud/);
  });

  test(`Journal introduction and description follow the approved copy (${locale})`, async () => {
    const page = loader(locale)("src/system/pages/journal.tsx");
    const html = renderToStaticMarkup(await page.default(locale));
    const header = html.match(/<header class="journal-header">([\s\S]*?)<\/header>/)[1];
    const heading = locale === "fr"
      ? "Ce journal raconte le travail sur des systèmes d'IA en entreprise."
      : "This journal describes work on AI systems in businesses.";
    const description = locale === "fr"
      ? "Les articles décrivent ce qui a fonctionné et ce qui a échoué, avec les dates et les constats."
      : "The articles describe what worked and what failed, with dates and findings.";
    assert.equal(text(header.match(/<h1>(.*?)<\/h1>/)[1]), heading);
    assert.equal(text(header.match(/<p>(.*?)<\/p>/)[1]), description);
    const metadata = await page.generateMetadata(locale);
    assert.equal(metadata.description, description);
    assert.equal(metadata.openGraph.description, description);
  });
}
