import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import * as nextServer from "next/server.js";

import { RETIRED_JOURNAL_SLUGS } from "../src/system/retired-journal.ts";
import { loader } from "./helpers/site-v1-render.mjs";

const { proxy } = loader("en", { "next/server": nextServer })("src/proxy.ts");

test("each retired Journal URL returns 410 in English and French", () => {
  for (const slug of RETIRED_JOURNAL_SLUGS) for (const prefix of ["", "/fr"]) {
    const response = proxy(new nextServer.NextRequest(`https://parrit.ai${prefix}/journal/${slug}`));
    assert.equal(response.status, 410, `${prefix}/journal/${slug}`);
  }
});

test("public generated content does not link to a retired Journal slug", () => {
  const publicContent = readFileSync("public/llms.txt", "utf8");
  for (const slug of RETIRED_JOURNAL_SLUGS) {
    assert.doesNotMatch(publicContent, new RegExp(`/journal/${slug}(?:[?#\\s]|$)`, "u"), slug);
  }
});
