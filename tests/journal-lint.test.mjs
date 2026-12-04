import assert from "node:assert/strict";
import test from "node:test";
import { existsSync, readFileSync, cpSync, mkdtempSync, mkdirSync, rmSync, realpathSync, symlinkSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";
import { lintArticle, lintJournal, writeJournalReport } from "../scripts/journal-lint.mjs";

import { paragraphs, valid } from "./helpers/journal-article.mjs";

const forbiddenPhrases = JSON.parse(readFileSync("content/journal/lint-mots-interdits.json", "utf8"));

test("journal lint accepts a conforming article", () => {
  assert.deepEqual(lintArticle({ raw: valid, filename: "valid.mdx", locale: "en", forbiddenPhrases }), []);
});

const cases = [
  ["1", raw => raw.replace("reviewedBy: \"Ada Lovelace\"\n", "")],
  ["2", raw => raw.replace("This answer", "This — answer")],
  ["3", raw => raw.replace("This answer", "This answer :")],
  ["4", raw => raw.replace(/^This answer[^\n]+$/m, "A short introduction without digits.")],
  ["5", raw => raw.replace(paragraphs, "short words")],
  ["6", raw => raw.replace("This answer", "This changes everything")],
  ["7", raw => raw.replace("This answer", "Laparra says this answer")],
  ["8", raw => raw.replace("alt: \"A measured feature image for the article\"", "alt: \"\"")],
];
for (const [rule, transform] of cases) test(`journal lint rejects rule ${rule}`, () => {
  const errors = lintArticle({ raw: transform(valid), filename: "invalid.mdx", locale: "en", forbiddenPhrases });
  assert.ok(errors.some(error => error.startsWith(`règle ${rule}:`)), errors.join("\n"));
});

test("journal lint rejects duplicate published slugs", (t) => {
  const root = mkdtempSync(path.join(tmpdir(), "journal-lint-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(path.join(root, "content/journal/fr"), { recursive: true });
  writeFileSync(path.join(root, "content/journal/lint-mots-interdits.json"), JSON.stringify(forbiddenPhrases));
  writeFileSync(path.join(root, "content/journal/historiques.json"), JSON.stringify({ en: [], fr: [] }));
  writeFileSync(path.join(root, "content/journal/one.mdx"), valid);
  writeFileSync(path.join(root, "content/journal/two.mdx"), valid.replace("slug: \"measured-rule\"", "slug: \"measured-rule\""));
  assert.ok(lintJournal(root).some(error => error.includes("slug publié dupliqué")));
});

test("a French translation may reuse its original slug", (t) => {
  const root = mkdtempSync(path.join(tmpdir(), "journal-lint-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(path.join(root, "content/journal/fr"), { recursive: true });
  writeFileSync(path.join(root, "content/journal/lint-mots-interdits.json"), JSON.stringify(forbiddenPhrases));
  writeFileSync(path.join(root, "content/journal/historiques.json"), JSON.stringify({ en: [], fr: [] }));
  writeFileSync(path.join(root, "content/journal/one.mdx"), valid);
  writeFileSync(path.join(root, "content/journal/fr/measured-rule.mdx"), valid.replace("slug: \"measured-rule\"", "slug: \"measured-rule\"\ntranslationOf: \"measured-rule\""));
  assert.equal(lintJournal(root).some(error => error.includes("slug publié dupliqué")), false);
});

test("historical articles report non-blocking gaps only on the explicit report command", (t) => {
  const root = mkdtempSync(path.join(tmpdir(), "journal-lint-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(path.join(root, "content/journal"), { recursive: true });
  mkdirSync(path.join(root, "public/journal/measured-rule"), { recursive: true });
  writeFileSync(path.join(root, "public/journal/measured-rule.jpg"), "fixture");
  writeFileSync(path.join(root, "public/journal/measured-rule/schema.svg"), "<svg xmlns=\"http://www.w3.org/2000/svg\"/>");
  writeFileSync(path.join(root, "content/journal/lint-mots-interdits.json"), JSON.stringify(forbiddenPhrases));
  writeFileSync(path.join(root, "content/journal/historiques.json"), JSON.stringify({ en: ["measured-rule"], fr: [] }));
  writeFileSync(path.join(root, "content/journal/legacy.mdx"), valid.replace("updatedAt: \"2026-11-29\"\n", "").replace("reviewedBy: \"Ada Lovelace\"\n", "").replace("format: 2\n", ""));
  assert.deepEqual(lintJournal(root), []);
  assert.equal(existsSync(path.join(root, "content/journal/A-METTRE-AU-FORMAT.md")), false);
  writeJournalReport(root);
  const report = readFileSync(path.join(root, "content/journal/A-METTRE-AU-FORMAT.md"), "utf8");
  assert.match(report, /legacy\.mdx/);
  assert.match(report, /updatedAt manquant/);
});

test("a new article needs format 2 regardless of its date", (t) => {
  const root = mkdtempSync(path.join(tmpdir(), "journal-lint-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(path.join(root, "content/journal"), { recursive: true });
  writeFileSync(path.join(root, "content/journal/lint-mots-interdits.json"), JSON.stringify(forbiddenPhrases));
  writeFileSync(path.join(root, "content/journal/historiques.json"), JSON.stringify({ en: [], fr: [] }));
  writeFileSync(path.join(root, "content/journal/future.mdx"), valid.replace("format: 2\n", "").replace("slug: \"measured-rule\"", "slug: \"future\""));
  assert.ok(lintJournal(root).some(error => error.includes("format: 2 obligatoire")));
});

test("drafts are ignored, historic dashes and clients still block, and French typography is allowed", (t) => {
  const root = mkdtempSync(path.join(tmpdir(), "journal-lint-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(path.join(root, "content/journal/fr"), { recursive: true });
  writeFileSync(path.join(root, "content/journal/lint-mots-interdits.json"), JSON.stringify(forbiddenPhrases));
  writeFileSync(path.join(root, "content/journal/historiques.json"), JSON.stringify({ en: ["historic"], fr: ["measured-rule"] }));
  writeFileSync(path.join(root, "content/journal/draft.mdx"), valid.replace("format: 2", "status: draft").replace("slug: \"measured-rule\"", "slug: \"draft\"").replace("reviewedBy", "missing"));
  writeFileSync(path.join(root, "content/journal/historic.mdx"), valid.replace("format: 2\n", "").replace("slug: \"measured-rule\"", "slug: \"historic\"").replace("This answer", "Laparra — says this answer"));
  writeFileSync(path.join(root, "content/journal/fr/measured-rule.mdx"), valid.replace("This answer", "Cette réponse : explique").replace("slug: \"measured-rule\"", "slug: \"measured-rule\"\ntranslationOf: \"measured-rule\""));
  const errors = lintJournal(root);
  assert.ok(errors.some(error => error.includes("règle 2:")));
  assert.ok(errors.some(error => error.includes("règle 7:")));
  assert.equal(errors.some(error => error.includes("règle 3:")), false);
  assert.equal(errors.some(error => error.includes("draft.mdx")), false);
});

test("rule 1 covers every constrained sub-rule", () => {
  const variants = [
    raw => raw.replace("A measured rule for reliable systems", "x".repeat(91)),
    raw => raw.replace(/description: .*/, `description: "${"x".repeat(59)}"`),
    raw => raw.replace(/description: .*/, `description: "${"x".repeat(161)}"`),
    raw => raw.replace(/  - title: "Third study"[\s\S]*?date: "2026-03-01"\n/, ""),
    raw => raw.replace("  - title: \"Third study\"", ["Fourth", "Fifth", "Sixth", "Seventh", "Eighth", "Ninth"].map((name, index) => `  - title: \"${name} study\"\n    url: \"https://example.com/${name.toLowerCase()}\"\n    date: \"2026-0${index + 4}-01\"`).join("\n") + "\n  - title: \"Third study\""),
    raw => raw.replace("updatedAt: \"2026-11-29\"", "updatedAt: \"2026-01-01\""),
    raw => raw.replace("reviewedAt: \"2026-11-29\"", "reviewedAt: \"2026-13-45\""),
    raw => raw.replace("  role: \"Research editor\"\n", ""),
    raw => raw.replace("question: \"How do teams make a production system reliable?\"\n", ""),
    raw => raw.replace("https://example.com/one", "http://example.com/one"),
    raw => raw.replace("    date: \"2026-01-01\"\n", ""),
    raw => raw.replace("## Replay the evidence", "## Four\n\ntext\n\n## Five\n\ntext\n\n## Six\n\ntext\n\n## Replay the evidence"),
    raw => raw.replace("## Name the owner\n\nThe named owner reviews the evidence before release.\n\n", ""),
    raw => raw.replace("src: \"/journal/measured-rule.jpg\"", "src: \"https://example.com/image.jpg\""),
  ];
  for (const variant of variants) assert.ok(lintArticle({ raw: variant(valid), filename: "invalid.mdx", locale: "en", forbiddenPhrases }).some(error => error.startsWith("règle 1:")));
  assert.ok(lintArticle({ raw: valid, filename: "fr.mdx", locale: "fr", forbiddenPhrases }).some(error => error.includes("translationOf")));
});

// §8.23: imports must resolve before testing the executable's entry-point guard.
test("23: executable lint reports failure and success from a path containing a space", (t) => {
  const root = realpathSync(mkdtempSync(path.join(tmpdir(), "journal lint ")));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  cpSync("scripts", path.join(root, "scripts"), { recursive: true });
  mkdirSync(path.join(root, "src/system"), { recursive: true });
  cpSync("src/system/public-clients.ts", path.join(root, "src/system/public-clients.ts"));
  symlinkSync(realpathSync("node_modules"), path.join(root, "node_modules"), "dir");
  mkdirSync(path.join(root, "content/journal"), { recursive: true });
  mkdirSync(path.join(root, "public/journal/measured-rule"), { recursive: true });
  writeFileSync(path.join(root, "public/journal/measured-rule.jpg"), "fixture");
  writeFileSync(path.join(root, "public/journal/measured-rule/schema.svg"), "<svg xmlns=\"http://www.w3.org/2000/svg\"/>");
  writeFileSync(path.join(root, "content/journal/lint-mots-interdits.json"), JSON.stringify(forbiddenPhrases));
  writeFileSync(path.join(root, "content/journal/historiques.json"), JSON.stringify({ en: [], fr: [] }));
  const article = path.join(root, "content/journal/candidate.mdx");
  const run = () => {
    const result = spawnSync(process.execPath, [path.join(root, "scripts/journal-lint.mjs")], {
      cwd: root, encoding: "utf8", timeout: 10_000,
    });
    assert.ifError(result.error);
    return result;
  };
  writeFileSync(article, valid.replace("format: 2\n", ""));
  const rejected = run();
  assert.equal(rejected.status, 1, rejected.stderr);
  assert.match(rejected.stderr, /content\/journal\/candidate\.mdx: règle 1: format: 2 obligatoire/);
  assert.doesNotMatch(rejected.stdout, /Journal lint passed\./);
  writeFileSync(article, valid);
  const accepted = run();
  assert.equal(accepted.status, 0, accepted.stderr);
  assert.match(accepted.stdout, /Journal lint passed\./);
});

function journalSandbox(t, raw, historic = { en: ["measured-rule"], fr: [] }, filename = "legacy.mdx") {
  const root = mkdtempSync(path.join(tmpdir(), "journal-history-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(path.dirname(path.join(root, "content/journal", filename)), { recursive: true });
  writeFileSync(path.join(root, "content/journal/lint-mots-interdits.json"), JSON.stringify(forbiddenPhrases));
  writeFileSync(path.join(root, "content/journal/historiques.json"), JSON.stringify(historic));
  mkdirSync(path.join(root, "public/journal/measured-rule"), { recursive: true });
  writeFileSync(path.join(root, "public/journal/measured-rule.jpg"), "fixture");
  writeFileSync(path.join(root, "public/journal/measured-rule/schema.svg"), "<svg xmlns=\"http://www.w3.org/2000/svg\"/>");
  writeFileSync(path.join(root, "content/journal", filename), raw);
  return root;
}

test("27: historical length-only violation is non-blocking", (t) => {
  const raw = valid.replace("format: 2\n", "").replace(paragraphs, "Short evidence.");
  // Prove that the fixture violates exactly one rule before testing the exemption.
  assert.deepEqual(lintArticle({ raw, filename: "legacy.mdx", locale: "en", forbiddenPhrases }), [
    "règle 5: corps doit faire 600 à 1 000 mots",
  ]);
  assert.deepEqual(lintJournal(journalSandbox(t, raw)), []);
});

test("27: historical format 2 article still receives strict validation", (t) => {
  const raw = valid.replace(/description: .*/, 'description: "Too short"');
  assert.deepEqual(lintJournal(journalSandbox(t, raw)), [
    "content/journal/legacy.mdx: règle 1: description doit contenir 60 à 160 caractères",
  ]);
});

test("27: a French-only historical slug is new in en", (t) => {
  const root = journalSandbox(t, valid.replace("format: 2\n", ""), { en: [], fr: ["measured-rule"] }, "en/candidate.mdx");
  assert.deepEqual(lintJournal(root), [
    "content/journal/en/candidate.mdx: règle 1: format: 2 obligatoire pour un nouvel article",
  ]);
});

test("27: lintArticle ignores an incomplete draft", () => {
  assert.deepEqual(lintArticle({ raw: "---\nstatus: draft\n---\nUnfinished.", filename: "draft.mdx", locale: "en", forbiddenPhrases }), []);
});

test("27: report excludes a non-historical slug without format 2", (t) => {
  const root = journalSandbox(t, valid.replace("format: 2\n", ""), { en: [], fr: [] }, "new.mdx");
  // Keep an eligible control so an empty/no-op report cannot pass.
  writeFileSync(path.join(root, "content/journal/historiques.json"), JSON.stringify({ en: ["legacy"], fr: [] }));
  writeFileSync(path.join(root, "content/journal/legacy.mdx"), valid.replace("format: 2\n", "").replace('slug: "measured-rule"', 'slug: "legacy"').replace(paragraphs, "Short evidence."));
  writeJournalReport(root);
  const report = readFileSync(path.join(root, "content/journal/A-METTRE-AU-FORMAT.md"), "utf8");
  assert.match(report, /`content\/journal\/legacy\.mdx` : règle 5:/);
  assert.doesNotMatch(report, /new\.mdx|measured-rule/);
});

for (const [name, transform, expected] of [
  ["accepts a present SVG schema", raw => raw, undefined],
  ["rejects a missing SVG schema", raw => raw, "règle 9:"],
  ["rejects a PNG schema", raw => raw.replace("schema.svg", "schema.png"), "règle 9:"],
  ["rejects a short schema alt", raw => raw.replace("A schema showing the three evidence checks in sequence", "short"), "règle 9:"],
  ["rejects a schema from another slug", raw => raw.replace("/journal/measured-rule/schema.svg", "/journal/another/schema.svg"), "règle 9:"],
	["rejects a missing feature image", raw => raw.replace("/journal/measured-rule.jpg", "/journal/missing.jpg"), "règle 10:"],
	["rejects a feature image outside public", raw => raw.replace("/journal/measured-rule.jpg", "/../package.json"), "règle 10:"],
	["rejects an external feature image", raw => raw.replace("/journal/measured-rule.jpg", "https://example.com/header.jpg"), "règle 10:"],
	["rejects a booking link in the body", raw => `${raw}\n\n[Book](/rendez-vous)`, "règle 11:"],
	["rejects an external body image", raw => `${raw}\n\n![A remote illustration with enough descriptive text](https://example.com/schema.svg)`, "règle 9:"],
]) test(`format 2 ${name}`, (t) => {
	const root = journalSandbox(t, transform(valid), { en: [], fr: [] }, "candidate.mdx");
	if (name === "rejects a missing SVG schema") rmSync(path.join(root, "public/journal/measured-rule/schema.svg"));
	if (name === "rejects a PNG schema") writeFileSync(path.join(root, "public/journal/measured-rule/schema.png"), "fixture");
	if (name === "rejects a schema from another slug") {
		mkdirSync(path.join(root, "public/journal/another"), { recursive: true });
		writeFileSync(path.join(root, "public/journal/another/schema.svg"), "<svg xmlns=\"http://www.w3.org/2000/svg\"/>");
	}
  const errors = lintJournal(root);
  if (expected) assert.ok(errors.some(error => error.includes(expected)), errors.join("\n"));
  else assert.deepEqual(errors, []);
});

for (const [destination, rejected] of [
	["https://cal.com/x", true],
	["https://calendly.com/x", true],
	["https://app.cal.com/x", true],
	["https://www.medical.com/x", false],
	["https://practical.com", false],
	["/fr/rendez-vous", true],
	["https://parrit.ai/rendez-vous", true],
]) test(`format 2 booking destination ${destination}`, (t) => {
	const root = journalSandbox(t, `${valid}\n\n[Destination](${destination})`, { en: [], fr: [] }, "candidate.mdx");
	const errors = lintJournal(root);
	assert.equal(errors.some(error => error.includes("règle 11:")), rejected, errors.join("\n"));
});

test("format 2 French translation may share its original schema", (t) => {
  const root = journalSandbox(t, valid.replace('slug: "measured-rule"', 'slug: "translated"\ntranslationOf: "measured-rule"'), { en: [], fr: [] }, "fr/translated.mdx");
  assert.deepEqual(lintJournal(root), []);
});
