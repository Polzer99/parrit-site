import assert from "node:assert/strict";
import test from "node:test";

import { fetchSource, numericFacts, publicSourceUrl, sourceFresh } from "../scripts/journal-machine-gates.mjs";
import { withinDeadline } from "../scripts/journal-machine-io.mjs";
import { verifiedMaterial } from "../scripts/journal-machine-research.mjs";

const today = "2026-12-04";
const safeDns = async () => [{ address: "1.1.1.1" }];
const page = (first, second) => `<meta name="date" content="2026-08-01"><p>${first}</p><p>${second}</p>`;
const sources = [0, 1, 2].map(index => ({
  url: `https://insee.fr/report-${index}`,
  title: `Study ${index}`,
  author: "Insee",
  kind: "study",
  facts: [`${20 + index} % des dossiers sont vérifiés.`, `${100 + index} équipes participent.`],
}));

test("publicSourceUrl rejects private, refused and unregistered sources", () => {
  for (const url of ["http://insee.fr/a", "https://127.0.0.1/a", "https://forbes.com/a", "https://example.com/a"]) {
    assert.throws(() => publicSourceUrl(url));
  }
  assert.equal(publicSourceUrl("https://insee.fr/a").hostname, "insee.fr");
});

test("fetchSource checks redirects, DNS, user agent and caches consumed sources", async () => {
  let calls = 0;
  const cache = new Map();
  const value = await fetchSource("https://insee.fr/old", {
    resolve: safeDns,
    sourceCache: cache,
    today,
    fetchImpl: async (url, request) => {
      calls += 1;
      assert.equal(request.headers["User-Agent"], "ParritJournalBot/1.0");
      if (url.endsWith("/old")) return new Response("", { status: 302, headers: { location: "/2026/08/01/report" } });
      return new Response(page("12 % des dossiers sont vérifiés.", "100 équipes participent."));
    },
  });
  assert.match(value, /12 %/);
  await fetchSource("https://insee.fr/old", { resolve: safeDns, sourceCache: cache, today, fetchImpl: async () => { throw new Error("second read"); } });
  assert.equal(calls, 2);
  await assert.rejects(fetchSource("https://insee.fr/a", { resolve: async () => [{ address: "127.0.0.1" }] }), /privée/);
  await assert.rejects(fetchSource("https://insee.fr/a", { resolve: safeDns, fetchImpl: async () => new Response("", { status: 302, headers: { location: "https://127.0.0.1/a" } }) }), /non publique/);
});

test("fetchSource preserves the size limit when cancellation fails", async () => {
  await assert.rejects(fetchSource("https://insee.fr/a", {
    resolve: safeDns,
    fetchImpl: async () => ({ status: 200, headers: new Headers({ "content-length": "5000001" }), body: { cancel: async () => { throw new Error("cancel failed"); } } }),
  }), error => error.code === "SOURCE_TOO_LARGE");
});

test("numeric facts normalize decimals, thousands, percentages and units while excluding calendar years", () => {
  assert.deepEqual(numericFacts("En 2026, 1 200 personnes ont gagné 12,5 % en 3 heures."), ["12.5%", "1200", "3"]);
  assert.deepEqual(numericFacts("In 2026, 1,200 people gained 12.5 percent in 3 hours.", "en"), ["12.5%", "1200", "3"]);
});

test("source freshness distinguishes usage, studies and dated laws", () => {
  assert.equal(sourceFresh({ published_at: "2026-06-05", kind: "usage" }, today), true);
  assert.equal(sourceFresh({ published_at: "2026-05-01", kind: "usage" }, today), false);
  assert.equal(sourceFresh({ published_at: "2025-07-01", kind: "study" }, today), true);
  assert.equal(sourceFresh({ published_at: "2023-01-01", kind: "law" }, today), true);
});

test("withinDeadline avoids expired work and observes a late rejection", async () => {
  const expired = new AbortController();
  expired.abort(new DOMException("expired", "TimeoutError"));
  let started = false;
  await assert.rejects(withinDeadline(() => { started = true; }, expired.signal), /expired/);
  assert.equal(started, false);
  const active = new AbortController();
  let rejectLate;
  const pending = withinDeadline(() => new Promise((resolve, reject) => { rejectLate = reject; active.abort(new DOMException("late", "TimeoutError")); }), active.signal);
  await assert.rejects(pending, /late/);
  rejectLate(new Error("observed late rejection"));
});

test("verifiedMaterial requires three pages and four page-verified facts", async () => {
  const diagnostics = { sources_ecartees: [], sources_acceptees: [] };
  const accepted = await verifiedMaterial(sources, {
    today,
    resolve: safeDns,
    fetchImpl: async url => {
      const index = Number(url.at(-1));
      return new Response(page(`${20 + index} % des dossiers sont vérifiés.`, `${100 + index} équipes participent.`));
    },
  }, diagnostics);
  assert.equal(accepted.length, 3);
  await assert.rejects(verifiedMaterial(sources.slice(0, 2), { today, resolve: safeDns, fetchImpl: async () => new Response(page("20 % des dossiers sont vérifiés.", "100 équipes participent.")) }), /materiau_insuffisant/);
  await assert.rejects(verifiedMaterial(sources, { today, resolve: safeDns, fetchImpl: async () => new Response(page("20 % des dossiers sont vérifiés.", "100 équipes participent.")) }), /materiau_insuffisant/);
});
