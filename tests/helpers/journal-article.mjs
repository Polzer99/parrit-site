// A complete format-2 article shared by lint and publication integration tests.
export const paragraphs = Array.from({ length: 12 }, (_, index) => `This evidence-backed paragraph has ${index + 1} measured facts and enough plain language to explain a repeatable operating decision without commercial claims, ${"with documented evidence ".repeat(12)}for a responsible reader.`).join("\n\n");
export const valid = `---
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
  alt: "A measured feature image for the article"
reviewedBy: "Ada Lovelace"
reviewedAt: "2026-11-29"
format: 2
---

This answer gives teams 3 checks before a production change: identify the owner, capture a baseline, and replay the same evidence after release. It replaces hopeful deployment with an observable decision that can be reviewed when results differ, and it gives operators a clear way to stop, compare, and correct a change before it harms users.

![A schema showing the three evidence checks in sequence](/journal/measured-rule/schema.svg)

## Capture a baseline

${paragraphs}

## Name the owner

The named owner reviews the evidence before release.

## Replay the evidence

The same checks are replayed after release.`;
