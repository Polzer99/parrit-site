import assert from "node:assert/strict";
import test from "node:test";

import { parseLegacySources, parseStandardSources } from "../src/system/journal-data.ts";

test("parses the historical source shape separately", () => {
  assert.deepEqual(parseLegacySources([{ label: "Archive", url: "https://example.com/archive", publisher: "Example" }], "legacy.mdx"), [{ label: "Archive", url: "https://example.com/archive", publisher: "Example" }]);
});

test("parses the standard dated source shape separately", () => {
  assert.deepEqual(parseStandardSources([{ title: "Study", url: "https://example.com/study", date: "2026-11-29" }], "standard.mdx"), [{ title: "Study", url: "https://example.com/study", date: "2026-11-29" }]);
});
