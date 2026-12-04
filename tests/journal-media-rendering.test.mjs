import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("Journal Markdown images stay responsive and lazy", () => {
  const body = readFileSync("src/system/components/JournalMachineBody.tsx", "utf8");
  const page = readFileSync("src/system/pages/article.tsx", "utf8");
  const css = readFileSync("src/system/system.css", "utf8");
  assert.match(body, /components=\{\{ img:.*loading="lazy"/s);
  assert.match(page, /components=\{\{ img:.*loading="lazy"/s);
  assert.match(css, /\.journal-body img\s*\{[^}]*max-width: 100%;[^}]*height: auto;[^}]*display: block;/s);
});
