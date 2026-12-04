import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { main, parseResearchArgs, runResearch } from "../scripts/journal-recherche.mjs";

const question = "Comment une PME industrielle vérifie-t-elle ses sources IA ?";
const sources = [
  ["https://insee.fr/one", "First study"],
  ["https://oecd.org/two", "Second study"],
  ["https://cnil.fr/three", "Third study"],
];

function response({ cost = 0.01, refused = false } = {}) {
  const citations = sources.map(([url, title]) => ({ type: "url_citation", url_citation: { url, title } }));
  if (refused) citations.push({ type: "url_citation", url_citation: { url: "https://forbes.com/reprise", title: "Refused" } });
  const metadata = { sources: sources.map(([url], index) => ({ url, published_at: "2026-08-01", author: `Publisher ${index + 1}`, kind: "study", facts: [`${index + 11} % des dossiers sont vérifiés.`, `${index + 101} équipes participent.`] })) };
  return { choices: [{ message: { content: JSON.stringify(metadata), annotations: citations } }], usage: { cost } };
}

function fetchFixture(options = {}) {
  return async (url, request = {}) => {
    if (url === "https://openrouter.ai/api/v1/chat/completions") {
      const body = JSON.parse(request.body);
      const content = body.plugins ? response(options).choices[0].message.content : JSON.stringify({ institutions: ["PME industrie étude"], presse_editeurs: ["PME industrie enquête"], contradiction: ["IA limites" ] });
      return new Response(JSON.stringify(body.plugins ? response(options) : { choices: [{ message: { content } }], usage: { cost: options.cost ?? 0.01 } }));
    }
    const index = sources.findIndex(([source]) => source === url);
    return new Response(`<meta name="date" content="2026-08-01"><p>${index + 11} % des dossiers sont vérifiés.</p><p>${index + 101} équipes participent.</p>`);
  };
}

test("research CLI parses the supported options", () => {
  assert.deepEqual(parseResearchArgs(["--question", question, "--pilier", "audit-pme", "--offre", "audit"]), { question, pilier: "audit-pme", offre: "audit", out: undefined });
  assert.throws(() => parseResearchArgs(["--question", question, "--pilier", "unknown"]), /--pilier invalide/);
});

test("a question produces a format-2-compatible research brief and records refused domains", async () => {
  const brief = await runResearch({ question, pilier: "audit-pme", offre: "audit", apiKey: "fixture", fetchImpl: fetchFixture({ refused: true }), now: () => new Date("2026-12-04T10:00:00Z"), sourceOptions: { resolve: async () => [{ address: "1.1.1.1" }] } });
  assert.equal(brief.question, question);
  assert.equal(brief.date_recherche, "2026-12-04");
  assert.equal(brief.sources.length, 3);
  for (const source of brief.sources) {
    assert.equal(typeof source.title, "string");
    assert.match(source.url, /^https:/);
    assert.match(source.date, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(source.extraits.length > 0);
    assert.ok(source.faits_chiffres.length > 0);
    assert.notDeepEqual(source.extraits, source.faits_chiffres);
    assert.ok(source.faits_chiffres.every(fact => /^\d/.test(fact)));
  }
  assert.ok(brief.refus.some(item => item.url === "https://forbes.com/reprise" && item.motif === "domaine_refuse"));
  assert.equal(brief.cout_usd, 0.04);
});

test("research stops with a non-zero status when the cost ceiling is reached", async () => {
  const messages = [];
  const code = await main(["--question", question], { env: { OPENROUTER_API_KEY: "fixture", JOURNAL_COUT_MAX_USD: "0.01" }, fetchImpl: fetchFixture({ cost: 0.02 }), now: () => new Date("2026-12-04T10:00:00Z"), sourceOptions: { resolve: async () => [{ address: "1.1.1.1" }] }, error: value => messages.push(value) });
  assert.equal(code, 1);
  assert.match(messages.join("\n"), /plafond de coût atteint/);
});

test("research exits with code 2 without its only secret", async () => {
  const messages = [];
  const code = await main(["--question", question], { env: {}, error: value => messages.push(value) });
  assert.equal(code, 2);
  assert.match(messages.join("\n"), /OPENROUTER_API_KEY manquante/);
});

test("research command has no repository or hosting API path", () => {
  const source = readFileSync(new URL("../scripts/journal-recherche.mjs", import.meta.url), "utf8");
  assert.doesNotMatch(source, /api\.github\.com|\bgit\b/u);
});
