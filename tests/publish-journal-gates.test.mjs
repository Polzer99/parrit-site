import assert from "node:assert/strict";
import test from "node:test";
import { spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { gateFichesInternes, gateNoms, gateRepetition, gateSlug } from "../scripts/journal-gates.mjs";

import { valid } from "./helpers/journal-article.mjs";

function runPublisher(t, body, publicationMetadata = ["format: 2", "reviewedBy: Editor", "reviewedAt: '2026-11-29'"], { raw, slug = "entity-proof", stubLaterGates = false, includeSchemaAsset = true } = {}) {
  const root = realpathSync(mkdtempSync(path.join(tmpdir(), "entity-publisher-")));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const repo = fileURLToPath(new URL("..", import.meta.url));
  for (const directory of ["scripts", "scripts/lib", "tests", "src", "src/system", "content/journal", "public", "docs", "home"]) {
    mkdirSync(path.join(root, directory), { recursive: true });
  }
  if (includeSchemaAsset) {
    mkdirSync(path.join(root, "public/journal", slug), { recursive: true });
    writeFileSync(path.join(root, "public/journal", `${slug}.jpg`), "fixture");
    writeFileSync(path.join(root, "public/journal", slug, "schema.svg"), "<svg xmlns=\"http://www.w3.org/2000/svg\"/>");
  }
  for (const file of ["src/system/public-clients.ts", "scripts/lib/public-clients.mjs", "scripts/publish-journal.mjs", "scripts/journal-gates.mjs", "scripts/journal-lint.mjs", "scripts/entity-spelling.mjs", "tests/entity-spelling.test.mjs", "content/journal/lint-mots-interdits.json", "content/journal/historiques.json"]) {
    copyFileSync(path.join(repo, file), path.join(root, file));
  }
  symlinkSync(realpathSync(path.join(repo, "node_modules")), path.join(root, "node_modules"), "dir");
  writeFileSync(path.join(root, `content/journal/${slug}.mdx`), raw ?? [
    "---", "title: Entity proof", "date: '2026-09-26'", "description: A distinct article", "slug: entity-proof", ...publicationMetadata, "---", body,
  ].join("\n"));
  // Only a dry run in an isolated tree; HOME also isolates prooflint/registry
  // should the ordering regress. No git or external services are available.
  const env = { ...process.env, HOME: path.join(root, "home"), PATH: "" };
  if (stubLaterGates) {
    // Only external gates are substituted. The actual publisher, spelling gate,
    // and journal lint run unmodified. No git executable is on PATH.
    env.PATH = path.join(root, "bin");
    mkdirSync(env.PATH);
    const trace = path.join(root, "gate-calls.jsonl");
    const commands = {
      python3: [[path.join(root, "home/parrit-os/tools/prooflint.py"), path.join(root, `content/journal/${slug}.mdx`)]],
      npm: [["run", "build"], ["run", "qa:brand:rev01"]],
    };
    for (const [command, allowedArgs] of Object.entries(commands)) {
      const executable = path.join(env.PATH, command);
      writeFileSync(executable, `#!${process.execPath}
const fs = require("node:fs");
const args = process.argv.slice(2);
if (!${JSON.stringify(allowedArgs)}.some(allowed => JSON.stringify(allowed) === JSON.stringify(args))) process.exit(97);
fs.appendFileSync(${JSON.stringify(trace)}, JSON.stringify([${JSON.stringify(command)}, ...args]) + "\\n");
`);
      chmodSync(executable, 0o755);
    }
  }
  // The publisher launches its own node --test process, not a nested test.
  delete env.NODE_TEST_CONTEXT;
  const result = spawnSync(process.execPath, ["scripts/publish-journal.mjs", slug, "--dry-run"], {
    cwd: root,
    env,
    encoding: "utf8",
    timeout: 10_000,
  });
  assert.ifError(result.error);
  return { ...result, root };
}

test("publisher refuses format 2 and human-review metadata before later gates", (t) => {
  const noFormat = runPublisher(t, "Public paragraph.", ["reviewedBy: Editor", "reviewedAt: '2026-11-29'"]);
  assert.equal(noFormat.status, 1);
  assert.match(noFormat.stderr, /format: 2 obligatoire/);

  const noReview = runPublisher(t, "Public paragraph.", ["format: 2"]);
  assert.equal(noReview.status, 1);
  assert.match(noReview.stderr, /reviewedBy et reviewedAt/);
});

test("publisher bloque une faute d'entité avant prooflint et build", (t) => {
  const result = runPublisher(t, "Paul Lamaraud.");
  assert.ifError(result.error);
  assert.equal(result.status, 1);
  const output = result.stdout + result.stderr;
  assert.match(output, /content\/journal\/entity-proof\.mdx:\d+: Lamaraud/);
  assert.doesNotMatch(output, /prooflint a bloqué|build Next|dry-run : gates vertes/);
});

for (const marque of ["{/*", "*/}", "FICHE D'ENTRÉE", "RAIL parrit"]) {
  test(`gateFichesInternes refuse la marque isolée ${marque}`, () => {
    for (const texte of [marque, `Public paragraph.\n\n${marque} · internal note`, `---\ntitle: Example\nnotes: |\n${marque}\n---\nPublic paragraph.`]) {
      const result = gateFichesInternes(texte);
      assert.equal(result.ok, false);
      assert.ok(result.motif.includes(marque));
    }
  });

  test(`publisher bloque ${marque} avant prooflint et build`, (t) => {
    const result = runPublisher(t, `Public paragraph.\n\n${marque} · internal note`);
    assert.ifError(result.error);
    assert.equal(result.status, 1);
    const output = result.stdout + result.stderr;
    assert.ok(output.includes(`fiche interne interdite : « ${marque} »`));
    assert.doesNotMatch(output, /prooflint a bloqué|build Next|dry-run : gates vertes/);
  });
}

test("gateFichesInternes accepte un article sans fiche et réserve RAIL parrit au début de ligne", () => {
  for (const texte of ["---\ntitle: A public article\n---\nPublic paragraph.\n\n## Next section\nMore text.", "A mention of RAIL parrit within a sentence."]) {
    assert.deepEqual(gateFichesInternes(texte), { ok: true });
  }
});

test("aucun fichier du Journal ne contient de marque interne", () => {
  const directory = new URL("../content/journal/", import.meta.url);
  const files = readdirSync(directory, { recursive: true, withFileTypes: true }).filter(entry => entry.isFile());
  assert.ok(files.length > 0);
  for (const file of files) {
    const filename = path.join(file.parentPath, file.name);
    assert.doesNotMatch(readFileSync(filename, "utf8"), /\{\/\*|\*\/\}|FICHE D'ENTRÉE|^RAIL parrit/mu, filename);
  }
});

test("gateSlug refuse un slug daté", () => {
  const result = gateSlug("infrastructure-ia-2026-08-29");

  assert.equal(result.ok, false);
  assert.match(result.motif, /date/i);
});

test("gateSlug refuse le préfixe journal-", () => {
  const result = gateSlug("journal-modeles-souverains");

  assert.equal(result.ok, false);
  assert.match(result.motif, /journal-/i);
});

test("gateSlug accepte un slug sain", () => {
  assert.deepEqual(gateSlug("modeles-souverains-en-production"), { ok: true });
});

test("gateNoms refuse un nom client sans tenir compte de la casse", () => {
  const result = gateNoms("---\ntitle: naval group déploie un système\n---");

  assert.equal(result.ok, false);
  assert.match(result.motif, /Naval Group/);
});

test("gateNoms ne déclenche pas sur une sous-chaîne", () => {
  assert.deepEqual(gateNoms("Clevernesse is not a client name."), { ok: true });
});

test("gateRepetition refuse une similarité Jaccard exactement égale à 0.6", () => {
  const result = gateRepetition(
    "deploy model safely today",
    "A distinct description",
    [
      {
        slug: "deployer-systeme-ia",
        title: "deploy model safely tomorrow",
        description: "Another summary",
      },
    ],
  );

  assert.equal(result.ok, false);
  assert.match(result.motif, /deployer-systeme-ia/);
});

test("gateRepetition compare aussi les descriptions", () => {
  const result = gateRepetition("A unique title", "models route work by risk", [
    {
      slug: "routage-par-risque",
      title: "A disjoint heading",
      description: "models route work by cost",
    },
  ]);

  assert.equal(result.ok, false);
  assert.match(result.motif, /routage-par-risque/);
});

test("gateRepetition accepte des titres et descriptions disjoints", () => {
  assert.deepEqual(
    gateRepetition("Model routing at scale", "Choose infrastructure by workload", [
      {
        slug: "securite-agents",
        title: "Securing autonomous agents",
        description: "Bound permissions before deployment",
      },
    ]),
    { ok: true },
  );
});

function candidate(slug = "measured-rule") {
  return valid.replaceAll("measured-rule", slug);
}

function assertPublisherRefusal(result, message) {
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.ok(result.stderr.split("\n").includes(`✗ front-matter : ${message}`), result.stderr);
  assert.doesNotMatch(result.stdout + result.stderr, /règle \d+:|Journal lint passed|standard Journal|dry-run : gates vertes/);
}

test("24: publisher rejects a reviewed format 2 candidate that fails lint", (t) => {
  const raw = candidate().replace("A measured rule for reliable systems", "x".repeat(91));
  const result = runPublisher(t, "", undefined, { raw, slug: "measured-rule", stubLaterGates: true });
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stderr, /content\/journal\/measured-rule\.mdx: règle 1: title dépasse 90 caractères/);
  assert.doesNotMatch(result.stdout, /standard Journal|build Next|dry-run : gates vertes/);
});

for (const field of ["reviewedBy", "reviewedAt"]) {
  test(`25: publisher rejects ${field} alone missing before lint`, (t) => {
    const raw = candidate().replace(new RegExp(`^${field}: .*\\n`, "m"), "");
    const result = runPublisher(t, "", undefined, { raw, slug: "measured-rule" });
    assertPublisherRefusal(result, "reviewedBy et reviewedAt sont obligatoires pour publier");
  });
}
for (const format of ["3", '"1"']) {
  test(`25: publisher rejects format ${format} before lint`, (t) => {
    const raw = candidate().replace("format: 2", `format: ${format}`);
    const result = runPublisher(t, "", undefined, { raw, slug: "measured-rule" });
    assertPublisherRefusal(result, "format: 2 obligatoire pour publier");
  });
}

test("26: publisher refuses a modified historical slug without format 2", (t) => {
  const historic = JSON.parse(readFileSync("content/journal/historiques.json", "utf8"));
  const slug = "one-card-one-action";
  assert.ok(historic.en.includes(slug));
  const result = runPublisher(t, "", undefined, { raw: candidate(slug).replace("format: 2\n", ""), slug, stubLaterGates: true });
  assert.deepEqual(JSON.parse(readFileSync(path.join(result.root, "content/journal/historiques.json"), "utf8")), historic);
  assertPublisherRefusal(result, "format: 2 obligatoire pour publier");
});

for (const slug of ["measured-rule", "one-card-one-action"]) test(`26: publisher accepts conforming ${slug} in dry-run`, (t) => {
  const result = runPublisher(t, "", undefined, { raw: candidate(slug), slug, stubLaterGates: true });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /Journal lint passed\./);
  assert.match(result.stdout, /dry-run : gates vertes, rien n'a été poussé/);
  const calls = readFileSync(path.join(result.root, "gate-calls.jsonl"), "utf8").trim().split("\n").map(line => JSON.parse(line));
  assert.deepEqual(calls, [
    ["python3", path.join(result.root, "home/parrit-os/tools/prooflint.py"), path.join(result.root, `content/journal/${slug}.mdx`)],
    ["npm", "run", "build"],
    ["npm", "run", "qa:brand:rev01"],
  ]);
});

test("publisher refuses a candidate whose schema file is absent", (t) => {
  const result = runPublisher(t, "", undefined, { raw: candidate(), slug: "measured-rule", stubLaterGates: true, includeSchemaAsset: false });
  assert.equal(result.status, 1, result.stdout + result.stderr);
  assert.match(result.stderr, /règle 9: au moins un schéma SVG/);
});
