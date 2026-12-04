import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { fetchSource, numericFacts, publicSourceUrl, sourceFresh, sourceVisibleText } from "../scripts/journal-machine-gates.mjs";
import { sourceFailure, withinDeadline } from "../scripts/journal-machine-io.mjs";
import { safeResearchError, verifiedMaterial } from "../scripts/journal-machine-research.mjs";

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
	for (const url of ["http://insee.fr/a", "https://127.0.0.1/a", "https://forbes.com/a", "https://example.com/a", "https://insee.fr:8443/a", "https://user:pass@insee.fr/a"]) {
		assert.throws(() => publicSourceUrl(url));
	}
	assert.equal(publicSourceUrl("https://insee.fr/a").hostname, "insee.fr");
	assert.equal(publicSourceUrl("https://hautsdefrance.fr/a", true).hostname, "hautsdefrance.fr");
	assert.throws(() => publicSourceUrl("https://insee.fr/a", true), /registre officiel/);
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
			assert.equal(request.redirect, "manual");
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

test("fetchSource rejects private DNS ranges and an empty resolution", async () => {
	for (const address of ["192.168.1.1", "172.20.1.1", "198.18.0.1", "224.0.0.1", "fd00::1"]) {
		await assert.rejects(fetchSource("https://insee.fr/a", { resolve: async () => [{ address }], fetchImpl: async () => { throw new Error("network guard"); } }), /privée/);
	}
	await assert.rejects(fetchSource("https://insee.fr/a", { resolve: async () => [], fetchImpl: async () => { throw new Error("network guard"); } }), /privée/);
});

test("fetchSource rejects private 307/308 redirects and a sixth redirect", async () => {
	for (const status of [307, 308]) {
		await assert.rejects(fetchSource("https://insee.fr/a", {
			resolve: safeDns,
			fetchImpl: async () => new Response("", { status, headers: { location: "https://192.168.1.1/private" } }),
		}), /non publique/);
	}
	let redirects = 0;
	await assert.rejects(fetchSource("https://insee.fr/a", {
		resolve: safeDns,
		fetchImpl: async () => new Response("", { status: 307, headers: { location: `https://insee.fr/redirect-${++redirects}` } }),
	}), /trop de redirections/);
	assert.equal(redirects, 6);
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

test("numericFacts expands 2,5 milliards", () => assert.deepEqual(numericFacts("Le marché atteint 2,5 milliards d'euros."), ["2500000000"]));
test("numericFacts excludes semantic versions", () => assert.deepEqual(numericFacts("La version v3.2.1 corrige le défaut."), []));

test("source freshness distinguishes usage, studies and dated laws", () => {
  assert.equal(sourceFresh({ published_at: "2026-06-05", kind: "usage" }, today), true);
  assert.equal(sourceFresh({ published_at: "2026-05-01", kind: "usage" }, today), false);
	assert.equal(sourceFresh({ published_at: "2025-07-01", kind: "study" }, today), true);
	assert.equal(sourceFresh({ published_at: "2023-01-01", kind: "law" }, today), true);
});

test("sourceFresh rejects a future publication", () => assert.equal(sourceFresh({ published_at: "2027-01-01", kind: "study" }, today), false));
test("sourceFresh rejects a twenty-month-old study", () => assert.equal(sourceFresh({ published_at: "2025-04-04", kind: "study" }, today), false));

test("sourceVisibleText excludes inline scripts", () => {
	assert.doesNotMatch(sourceVisibleText("<p>Visible 12 %.</p><script>const secret = '99 %';</script>"), /99 %/);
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

test("verifiedMaterial enforces exact thresholds and keeps extra facts from a duplicate page", async () => {
	const twoPages = sources.slice(0, 2).map((source, index) => ({ ...source, facts: [`${20 + index} % validés.`, `${30 + index} équipes.`] }));
	await assert.rejects(verifiedMaterial(twoPages, { today, resolve: safeDns, fetchImpl: async url => {
		const index = Number(url.at(-1));
		return new Response(page(`${20 + index} % validés.`, `${30 + index} équipes.`));
	} }), /materiau_insuffisant/);

	const bounded = sources.map((source, index) => ({ ...source, facts: index === 0 ? ["20 % validés.", "30 équipes."] : [`${40 + index} dossiers.`] }));
	const accepted = await verifiedMaterial(bounded, { today, resolve: safeDns, fetchImpl: async url => {
		const index = Number(url.at(-1));
		return new Response(page(index === 0 ? "20 % validés. 30 équipes." : `${40 + index} dossiers.`, "Texte sans chiffre."));
	} });
	assert.equal(accepted.length, 3);
	assert.equal(new Set(accepted.flatMap(source => source.facts)).size, 4);

	const duplicate = { ...bounded[0], facts: ["50 salariés."] };
	const merged = await verifiedMaterial([...bounded, duplicate], { today, resolve: safeDns, fetchImpl: async url => {
		const index = Number(url.at(-1));
		return new Response(page(index === 0 ? "20 % validés. 30 équipes. 50 salariés." : `${40 + index} dossiers.`, "Texte sans chiffre."));
	} });
	assert.equal(merged.length, 3);
	assert.ok(merged[0].facts.includes("50 salariés."));
});

test("verifiedMaterial excludes a fact without a number", async () => {
	const withText = sources.map((source, index) => ({ ...source, facts: [...source.facts, `Conclusion qualitative ${String.fromCharCode(65 + index)}.`] }));
	const accepted = await verifiedMaterial(withText, { today, resolve: safeDns, fetchImpl: async url => {
		const index = Number(url.at(-1));
		return new Response(page(`${20 + index} % des dossiers sont vérifiés.`, `${100 + index} équipes participent. Conclusion qualitative ${String.fromCharCode(65 + index)}.`));
	} });
	assert.ok(accepted.every(source => source.facts.every(fact => /\d/u.test(fact))));
});

test("safeResearchError redacts secrets from the environment", () => {
	const name = "JOURNAL_MUTATION_SECRET";
	const previous = process.env[name];
	process.env[name] = "never-print-this-key";
	try { assert.doesNotMatch(safeResearchError(new Error(`failure never-print-this-key`)), /never-print-this-key/); }
	finally { if (previous === undefined) delete process.env[name]; else process.env[name] = previous; }
});

test("sourceFailure returns every stable refusal reason", () => {
	for (const [error, expected] of [
		[Object.assign(new Error("late"), { name: "TimeoutError" }), "delai_depasse"],
		[Object.assign(new Error("large"), { code: "SOURCE_TOO_LARGE" }), "trop_lourde"],
		[new Error("HTTP 503"), "http_503"],
		[new Error("domaine refusé"), "domaine_refuse"],
		[Object.assign(new Error("killed"), { killed: true, signal: "SIGTERM" }), "delai_depasse"],
		[Object.assign(new Error("body"), { code: "UND_ERR_BODY_TIMEOUT" }), "delai_depasse"],
	]) assert.equal(sourceFailure(error), expected);
});

test("dead research exports and obsolete autopublish context are absent", () => {
	const gates = readFileSync(new URL("../scripts/journal-machine-gates.mjs", import.meta.url), "utf8");
	const io = readFileSync(new URL("../scripts/journal-machine-io.mjs", import.meta.url), "utf8");
	const context = readFileSync(new URL("../AI_CONTEXT.md", import.meta.url), "utf8");
	assert.doesNotMatch(gates, /sourceDatePresent/u);
	assert.doesNotMatch(gates, /export const SOURCE_HOSTS/u);
	assert.doesNotMatch(io, /export function (?:isTimeout|errorCode)/u);
	assert.doesNotMatch(context, /JOURNAL_AUTOPUBLISH/u);
	assert.match(context, /scripts\/publish-journal\.mjs[\s\S]*format: 2[\s\S]*reviewedBy/u);
});
