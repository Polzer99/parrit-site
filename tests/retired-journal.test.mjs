import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import * as nextServer from "next/server.js";
import { unstable_getResponseFromNextConfig } from "next/dist/experimental/testing/server/config-testing-utils.js";

import { RETIRED_JOURNAL_LEGACY_ROUTES, RETIRED_JOURNAL_RENAMES, RETIRED_JOURNAL_SLUGS } from "../src/system/retired-journal.ts";
import { loader } from "./helpers/site-v1-render.mjs";

const load = loader("en", { "next/server": nextServer });
const { proxy } = load("src/proxy.ts");
const nextConfig = load("next.config.ts").default;

test("each retired Journal URL returns 410 in English and French", () => {
  for (const slug of RETIRED_JOURNAL_SLUGS) for (const prefix of ["", "/fr"]) {
    const response = proxy(new nextServer.NextRequest(`https://parrit.ai${prefix}/journal/${slug}`));
    assert.equal(response.status, 410, `${prefix}/journal/${slug}`);
  }
});

test("config leaves retired canonical and legacy paths for the proxy to return 410", async () => {
  const origin = "http://localhost:3210";
  const paths = [
    ...RETIRED_JOURNAL_SLUGS.flatMap(slug => [`/journal/${slug}`, `/fr/journal/${slug}`]),
    ...Object.keys(RETIRED_JOURNAL_RENAMES).flatMap(slug => [`/journal/${slug}`, `/fr/journal/${slug}`]),
    ...Object.entries(RETIRED_JOURNAL_LEGACY_ROUTES).flatMap(([section, slugs]) => slugs.flatMap(slug => [`/${section}/${slug}`, `/fr/${section}/${slug}`])),
  ];
  for (const pathname of paths) {
    const configResponse = await unstable_getResponseFromNextConfig({ url: `${origin}${pathname}`, nextConfig });
    assert.equal(configResponse.status, 200, pathname);
    assert.equal(proxy(new nextServer.NextRequest(`${origin}${pathname}`)).status, 410, pathname);
  }
});

test("no internal content or generated public file links to a retired Journal slug", () => {
  const journalFiles = readdirSync("content/journal", { recursive: true }).filter(file => typeof file === "string" && file.endsWith(".mdx")).map(file => `content/journal/${file}`);
  const publicContent = [
    ...["public/llms.txt", "src/app/llms-full.txt/route.ts", "src/system/journal-themes.ts"].map(file => readFileSync(file, "utf8")),
    ...journalFiles.map(file => readFileSync(file, "utf8")),
  ].join("\n");
  for (const slug of RETIRED_JOURNAL_SLUGS) {
    assert.doesNotMatch(publicContent, new RegExp(`/journal/${slug}(?:[?#\\s]|$)`, "u"), slug);
  }
});

test("the retained publication set is exactly 25 English and 25 French editions", () => {
  for (const [directory, expected] of [["content/journal", 25], ["content/journal/fr", 25]]) {
    const filenames = readdirSync(directory).filter(file => file.endsWith(".mdx"));
    assert.equal(filenames.length, expected, directory);
    for (const slug of RETIRED_JOURNAL_SLUGS) assert.equal(filenames.includes(`${slug}.mdx`), false, `${directory}/${slug}`);
  }
});
