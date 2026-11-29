import assert from "node:assert/strict";
import test from "node:test";
import { existsSync, readFileSync, cpSync, mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import path from "node:path";
import { lintArticle, lintJournal, writeJournalReport } from "../scripts/journal-lint.mjs";

const forbiddenPhrases = JSON.parse(readFileSync("content/journal/lint-mots-interdits.json", "utf8"));
const paragraphs = Array.from({ length: 12 }, (_, index) => `This evidence-backed paragraph has ${index + 1} measured facts and enough plain language to explain a repeatable operating decision without commercial claims, ${"with documented evidence ".repeat(12)}for a responsible reader.`).join("\n\n");
const valid = `---
title: "A measured rule for reliable systems"
description: "A practical answer with enough detail for readers who need a clear, evidence-backed operating rule before changing a production system."
date: "2026-11-29"
updatedAt: "2026-11-29"
slug: "measured-rule"
author:
  name: "Ada Lovelace"
  role: "Research editor"
question: "How do teams make a production system reliable?"
sources:
  - title: "First study"
    url: "https://example.com/one"
    date: "2026-01-01"
  - title: "Second study"
    url: "https://example.com/two"
    date: "2026-02-01"
  - title: "Third study"
    url: "https://example.com/three"
    date: "2026-03-01"
image:
  src: "/journal/measured-rule.jpg"
  alt: "A measured system diagram"
reviewedBy: "Ada Lovelace"
reviewedAt: "2026-11-29"
format: 2
---

This answer gives teams 3 checks before a production change: identify the owner, capture a baseline, and replay the same evidence after release. It replaces hopeful deployment with an observable decision that can be reviewed when results differ, and it gives operators a clear way to stop, compare, and correct a change before it harms users.

## Capture a baseline

${paragraphs}

## Name the owner

The named owner reviews the evidence before release.

## Replay the evidence

The same checks are replayed after release.`;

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
  ["8", raw => raw.replace("alt: \"A measured system diagram\"", "alt: \"\"")],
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

test("the executable lint works from a path containing a space", (t) => {
  const root = mkdtempSync(path.join(tmpdir(), "journal lint "));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  cpSync("scripts", path.join(root, "scripts"), { recursive: true });
  mkdirSync(path.join(root, "content/journal"), { recursive: true });
  writeFileSync(path.join(root, "content/journal/lint-mots-interdits.json"), JSON.stringify(forbiddenPhrases));
  writeFileSync(path.join(root, "content/journal/historiques.json"), JSON.stringify({ en: [], fr: [] }));
  writeFileSync(path.join(root, "content/journal/bad.mdx"), valid.replace("format: 2\n", ""));
  assert.throws(() => execFileSync(process.execPath, [path.join(root, "scripts/journal-lint.mjs")], { cwd: root, stdio: "pipe" }));
});
