import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { lintArticle, lintJournal } from "../scripts/journal-lint.mjs";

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
  writeFileSync(path.join(root, "content/journal/one.mdx"), valid);
  writeFileSync(path.join(root, "content/journal/two.mdx"), valid.replace("slug: \"measured-rule\"", "slug: \"measured-rule\""));
  assert.ok(lintJournal(root).some(error => error.includes("slug publié dupliqué")));
});

test("a French translation may reuse its original slug", (t) => {
  const root = mkdtempSync(path.join(tmpdir(), "journal-lint-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(path.join(root, "content/journal/fr"), { recursive: true });
  writeFileSync(path.join(root, "content/journal/lint-mots-interdits.json"), JSON.stringify(forbiddenPhrases));
  writeFileSync(path.join(root, "content/journal/one.mdx"), valid);
  writeFileSync(path.join(root, "content/journal/fr/measured-rule.mdx"), valid.replace("slug: \"measured-rule\"", "slug: \"measured-rule\"\ntranslationOf: \"measured-rule\""));
  assert.equal(lintJournal(root).some(error => error.includes("slug publié dupliqué")), false);
});

test("legacy articles produce a remediation report without being unpublished", (t) => {
  const root = mkdtempSync(path.join(tmpdir(), "journal-lint-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(path.join(root, "content/journal"), { recursive: true });
  writeFileSync(path.join(root, "content/journal/lint-mots-interdits.json"), JSON.stringify(forbiddenPhrases));
  writeFileSync(path.join(root, "content/journal/legacy.mdx"), valid.replace("updatedAt: \"2026-11-29\"\n", "").replace("reviewedBy: \"Ada Lovelace\"\n", ""));
  assert.deepEqual(lintJournal(root), []);
  const report = readFileSync(path.join(root, "content/journal/A-METTRE-AU-FORMAT.md"), "utf8");
  assert.match(report, /legacy\.mdx/);
  assert.match(report, /updatedAt manquant/);
});

test("articles dated after the transition need format 2", (t) => {
  const root = mkdtempSync(path.join(tmpdir(), "journal-lint-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(path.join(root, "content/journal"), { recursive: true });
  writeFileSync(path.join(root, "content/journal/lint-mots-interdits.json"), JSON.stringify(forbiddenPhrases));
  writeFileSync(path.join(root, "content/journal/future.mdx"), valid.replaceAll("2026-11-29", "2026-11-30").replace("slug: \"measured-rule\"", "slug: \"future\""));
  assert.ok(lintJournal(root).some(error => error.includes("format: 2 obligatoire")));
});
