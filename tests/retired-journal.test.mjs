import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import test from "node:test";
import * as nextServer from "next/server.js";
import { unstable_getResponseFromNextConfig } from "next/dist/experimental/testing/server/config-testing-utils.js";

import { RETIRED_JOURNAL_LEGACY_ROUTES, RETIRED_JOURNAL_RENAMES, RETIRED_JOURNAL_SLUGS } from "../src/system/retired-journal.ts";
import nextTesting from "next/experimental/testing/server.js";
import { staticConstant } from "./helpers/static-constant.mjs";
import { loader } from "./helpers/site-v1-render.mjs";

// The installed Next testing package retains the pre-rename helper name.
const { unstable_doesMiddlewareMatch } = nextTesting;
const load = loader("en", { "next/server": nextServer });
const { proxy, config } = load("src/proxy.ts");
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

// Read the original config tables, not the filtered redirect output: a missing
// retired alias otherwise vanishes from both the redirects and the assertions.
test("28: every retired config alias is represented in the canonical tables", () => {
  const renames = staticConstant("next.config.ts", "RENOMMAGES_JOURNAL");
  const legacy = staticConstant("next.config.ts", "JOURNAL_LEGACY_ROUTES");
  let checkedRenames = 0;
  let checkedLegacy = 0;
  for (const [alias, target] of Object.entries(renames)) {
    if (!RETIRED_JOURNAL_SLUGS.includes(target)) continue;
    assert.equal(RETIRED_JOURNAL_RENAMES[alias], target, `journal/${alias} -> ${target}`);
    checkedRenames++;
  }
  for (const [section, slugs] of Object.entries(legacy)) for (const slug of slugs) {
    if (!RETIRED_JOURNAL_SLUGS.includes(renames[slug] ?? slug)) continue;
    assert.ok(RETIRED_JOURNAL_LEGACY_ROUTES[section]?.includes(slug), `${section}/${slug}`);
    checkedLegacy++;
  }
  assert.ok(checkedRenames > 0 && checkedLegacy > 0, "both alias families must be exercised");
});

test("29: proxy matcher covers Journal and every legacy route family", () => {
  const legacy = staticConstant("next.config.ts", "JOURNAL_LEGACY_ROUTES");
  const paths = ["/journal", "/fr/journal", "/blog", "/glossaire", "/actualite"];
  for (const section of ["journal", "blog", "glossaire", "actualite"]) {
    for (const prefix of ["", "/fr"]) paths.push(`${prefix}/${section}/candidate`, `${prefix}/${section}/candidate/`);
  }
  for (const [section, slugs] of Object.entries(legacy)) for (const slug of slugs) {
    for (const prefix of ["", "/fr"]) paths.push(`${prefix}/${section}/${slug}`);
  }
  for (const url of paths) assert.equal(unstable_doesMiddlewareMatch({ config, nextConfig, url }), true, url);
});

test("29: retired slugs with a trailing slash return 410", () => {
  for (const slug of RETIRED_JOURNAL_SLUGS) for (const prefix of ["", "/fr"]) {
    const url = `https://parrit.ai${prefix}/journal/${slug}/`;
    assert.equal(proxy(new nextServer.NextRequest(url)).status, 410, url);
  }
});

test("29: retained slugs are not Gone", () => {
  for (const prefix of ["", "/fr"]) {
    const url = `https://parrit.ai${prefix}/journal/one-card-one-action`;
    assert.notEqual(proxy(new nextServer.NextRequest(url)).status, 410, url);
  }
});
