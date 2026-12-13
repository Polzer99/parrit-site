import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { loader } from "./helpers/site-v1-render.mjs";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const home = read("src/system/components/SinglePage.tsx");
const copy = read("src/system/home-layers.ts");
const config = read("site.config.ts");

test("accueil clair follows the public information architecture", () => {
  for (const id of ["realisations", "terrain", "offres", "parcours", "partenaires", "journal", "questions", "contact"]) assert.match(home, new RegExp(`id=[{\\\"]+[^>]*${id}`));
  assert.doesNotMatch(home, /GoalHero|GoalDiagram|PathWalker|TechnologyBand|MobileCarousel/);
  assert.match(home, /business-island/);
});

test("home copy and booking events match the 13 December contract", () => {
  assert.match(copy, /Nous construisons des agents IA et des logiciels sur mesure à partir de votre savoir-faire\./);
  assert.match(copy, /We build AI agents and bespoke software from your expertise\./);
  assert.match(config, /paul-larmaraud\/premier-echange/);
  assert.match(config, /CAL_LINK_CONSULTING = "paul-larmaraud\/consulting-ia"/);
  assert.match(home, /rdv-hero/);
  assert.match(home, /rdv-consulting/);
  assert.doesNotMatch(config, /paul-larmaraud\/audit|ai-strategy-meeting/);
});

for (const locale of ["fr", "en"]) {
  test(`the ${locale} home renders the clear, static information architecture`, () => {
    const calendars = [];
    const load = loader(locale, { "./CalInline": { ParritCalInline: props => { calendars.push(props); return React.createElement("div", { "data-cal": "inline" }); } } });
    const { SinglePage } = load("src/system/components/SinglePage.tsx");
    const html = renderToStaticMarkup(React.createElement(SinglePage, { locale, contactQuery: "utm_source=newsletter&email=not-forwarded@example.invalid" }));
    const ids = locale === "fr"
      ? ["realisations", "terrain", "offres", "parcours", "partenaires", "journal", "questions", "contact"]
      : ["realisations", "in-the-field", "offers", "path", "team", "journal", "questions", "contact"];
    let previous = -1;
    for (const id of ids) {
      const position = html.indexOf(`id=\"${id}\"`);
      assert.ok(position > previous, `${id} follows the preceding section`);
      previous = position;
    }
    assert.equal((html.match(/data-evidence=/g) ?? []).length, 5);
    assert.doesNotMatch(html, /Laparra|Toyotomi|Hiolle|Transformation IA|AI transformation|Build With You/);
    assert.doesNotMatch(html, /GoalHero|PathWalker|MobileCarousel|TechnologyBand|data-node|<option/);
    assert.match(html, /role="img" aria-label=/);
    assert.equal((html.match(/<details/g) ?? []).length, 6);
    assert.equal((html.match(/<details open=""/g) ?? []).length, 1);
    assert.match(html, /stock-lot-1280\.webp/);
    assert.match(html, /formation-equipes-1200\.webp/);
    assert.match(html, /intervention-dirigeants-1199\.webp/);
    assert.match(html, /paul-larmaraud\/consulting-ia/);
    const consulting = new URL(html.match(/href="(https:\/\/cal\.com\/paul-larmaraud\/consulting-ia[^\"]*)"/)[1].replaceAll("&amp;", "&"));
    assert.equal(consulting.searchParams.get("metadata[source]"), "rdv-consulting");
    assert.equal(consulting.searchParams.get("utm_source"), "newsletter");
    assert.equal(consulting.searchParams.get("email"), null);
    assert.equal(calendars.length, 1);
    assert.equal(calendars[0].bookingParams["metadata[source]"], "rdv-contact");
  });
}

test("international home metadata, Organization and llms contain no city", async () => {
  const forbidden = /Tourcoing|Paris|Lille|Rueil-Malmaison/i;
  for (const locale of ["fr", "en"]) {
    const load = loader(locale);
    const metadata = await load("src/system/pages/home.tsx").generateMetadata(locale);
    const organization = load("src/system/jsonld.ts").organizationJsonLd(locale);
    assert.doesNotMatch(metadata.description, forbidden);
    assert.doesNotMatch(JSON.stringify(organization), forbidden);
    assert.equal("address" in organization, false);
    assert.equal("location" in organization, false);
    assert.equal("areaServed" in organization, false);
  }
  const generated = read("scripts/generate-llms.mjs");
  const llms = read("public/llms.txt");
  assert.doesNotMatch(generated, forbidden);
  assert.doesNotMatch(llms, forbidden);
});
