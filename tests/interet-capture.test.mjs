import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { runInNewContext } from "node:vm";
import { test } from "node:test";
import ts from "typescript";

const fixture = JSON.parse(readFileSync("tests/fixtures/site-email-event.json", "utf8"));
const input = {
  email: fixture.payload.email, interet: "full-os", pageOrigine: "/fr", lang: "fr",
  source: "site:quick-capture", submissionId: fixture.payload.submission_id,
  attribution: { utm_source: "essai" },
};
const fakeConfig = { SITE_EVENTS_SUPABASE_URL: "https://events.invalid/", SITE_EVENTS_SUPABASE_KEY: "insert-only-fixture" };
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const sources = new Map();
function harness({ env = fakeConfig, status = 201, failure } = {}) {
  const calls = [], logs = [], timeouts = [];
  const controller = new AbortController();
  const globals = {
    process: { env }, Response, Buffer,
    Date: class extends Date { constructor(...args) { super(...(args.length ? args : [fixture.payload.declare_le])); } },
    AbortSignal: { timeout(ms) { timeouts.push(ms); return controller.signal; } },
    console: { error(...args) { logs.push(args); } },
    fetch: async (url, options) => {
      calls.push({ url, ...options, rawBody: options.body, body: JSON.parse(options.body) });
      if (failure === "network") throw new Error(`private database error ${input.email}`);
      if (failure === "timeout") {
        return new Promise((resolve, reject) => {
          options.signal.addEventListener("abort", () => reject(options.signal.reason), { once: true });
          queueMicrotask(() => controller.abort(new DOMException("fixture timeout", "TimeoutError")));
        });
      }
      // The response body must never be read, even for an error.
      return { status, ok: status >= 200 && status < 300,
        text() { assert.fail("response body read"); }, json() { assert.fail("response body read"); } };
    },
  };
  const modules = new Map();
  function load(file) {
    if (modules.has(file)) return modules.get(file);
    if (!sources.has(file)) sources.set(file, ts.transpileModule(readFileSync(file, "utf8"), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    }).outputText);
    const loaded = { exports: {} };
    runInNewContext(sources.get(file), { ...globals, exports: loaded.exports, module: loaded,
      require(id) {
        if (id === "server-only") return {};
        if (id === "node:crypto") return { randomUUID };
        if (id === "@/lib/server/interets") return load("src/lib/server/interets.ts");
        if (id === "./leads") return load("src/lib/server/leads.ts");
        if (id === "./supabase") return load("src/lib/server/supabase.ts");
        throw new Error(`Unexpected dependency (network forbidden): ${id}`);
      },
    });
    modules.set(file, loaded.exports);
    return loaded.exports;
  }
  const route = load("src/app/api/interet/route.ts");
  return { calls, logs, timeouts, async post(body = input) {
    const response = await route.POST(new Request("http://localhost/api/interet", {
      method: "POST", body: typeof body === "string" ? body : JSON.stringify(body),
    }));
    return { status: response.status, body: await response.json() };
  } };
}

test("201 confirms one insert matching the event fixture, without reading back", async () => {
  const h = harness();
  assert.deepEqual(await h.post(), { status: 200, body: { ok: true, submissionId: input.submissionId } });
  assert.equal(h.calls.length, 1);
  assert.equal(h.calls[0].url, "https://events.invalid/rest/v1/os_events");
  assert.equal(h.calls[0].method, "POST");
  assert.equal(h.calls[0].redirect, "error");
  assert.deepEqual(h.calls[0].body, fixture);
  assert.deepEqual(h.timeouts, [8000]);
  assert.deepEqual(h.logs, []);
});

for (const status of [200, 202, 204, 301, 401, 409, 500]) test(`${status} cannot confirm persistence`, async () => {
  const h = harness({ status });
  assert.deepEqual(await h.post(), { status: 502, body: {
    ok: false, error: "enregistrement impossible", submissionId: input.submissionId,
  } });
  assert.equal(h.calls.length, 1);
  const log = JSON.parse(JSON.stringify(h.logs));
  assert.deepEqual(log, [["[api/interet] persistance échouée", {
    submissionId: input.submissionId, status, name: "ErreurEnregistrementInteret",
  }]]);
});
for (const failure of ["network", "timeout"]) test(`${failure} fails safely without retry`, async () => {
  const h = harness({ failure });
  const result = await h.post();
  assert.equal(result.status, 502);
  assert.deepEqual(result.body, { ok: false, error: "enregistrement impossible", submissionId: input.submissionId });
  assert.equal(h.calls.length, 1);
  assert.deepEqual(h.timeouts, [8000]);
  assert.doesNotMatch(JSON.stringify(h.logs), /essai@|private database|fixture timeout/);
  assert.deepEqual(JSON.parse(JSON.stringify(h.logs)), [["[api/interet] persistance échouée", {
    submissionId: input.submissionId,
    status: null,
    name: failure === "timeout" ? "TimeoutError" : "Error",
  }]]);
});
for (const missing of ["both", "SITE_EVENTS_SUPABASE_URL", "SITE_EVENTS_SUPABASE_KEY"]) test(`missing ${missing} has no legacy fallback`, async () => {
  const env = { ...fakeConfig, SUPABASE_URL: "https://legacy.invalid", SUPABASE_SERVICE_ROLE_KEY: "legacy-fixture" };
  for (const key of Object.keys(fakeConfig)) if (missing === "both" || key === missing) delete env[key];
  const h = harness({ env });
  assert.equal((await h.post()).status, 503);
  assert.equal(h.calls.length, 0);
  assert.deepEqual(JSON.parse(JSON.stringify(h.logs)), [["[api/interet] capture indisponible", {
    submissionId: input.submissionId,
  }]]);
});
for (const key of ["eyJfixture", "insert-only-fixture"]) test(`headers for ${key}`, async () => {
  const h = harness({ env: { ...fakeConfig, SITE_EVENTS_SUPABASE_KEY: key } });
  await h.post();
  assert.deepEqual(Object.fromEntries(new Headers(h.calls[0].headers)), {
    apikey: key, "content-type": "application/json", prefer: "return=minimal",
    ...(key.startsWith("eyJ") ? { authorization: `Bearer ${key}` } : {}),
  });
});

test("honeypot marks a recorded event, including whitespace", async () => {
  for (const confirmationRef of ["bot", " "]) {
    const h = harness();
    assert.equal((await h.post({ ...input, confirmationRef })).status, 200);
    assert.equal(h.calls.length, 1);
    assert.equal(h.calls[0].body.payload.suspect, true);
  }
});
test("ouvertAppel reaches the event payload", async () => {
  const h = harness();
  assert.equal((await h.post({ ...input, ouvertAppel: true })).status, 200);
  assert.equal(h.calls[0].body.payload.ouvert_appel, true);
});
test("test addresses use the existing isolated workspace rule", async () => {
  const h = harness();
  await h.post({ ...input, email: "essai+test-12@exemple.fr" });
  assert.equal(h.calls[0].body.workspace_id, "0000c0de-0000-4000-8000-000000000001");
});
test("field limits, string-only attribution and generated UUID", async () => {
  const h = harness();
  const result = await h.post({ ...input, submissionId: "not-a-uuid", idee: "i".repeat(301),
    entreprise: "e".repeat(121), pageOrigine: "p".repeat(201), source: "s".repeat(81),
    attribution: { number: 12, nested: {}, ...Object.fromEntries(Array.from({ length: 20 }, (_, i) => [`${i}`.padEnd(41, "k"), "v".repeat(201)])) },
  });
  assert.equal(result.status, 200);
  assert.match(result.body.submissionId, uuid);
  const p = h.calls[0].body.payload;
  assert.equal(p.submission_id, result.body.submissionId);
  for (const [field, length] of [["idee", 300], ["entreprise", 120], ["page_origine", 200], ["source", 80]]) assert.equal(p[field].length, length);
  assert.equal(Object.keys(p.attribution).length, 12);
  for (const [key, value] of Object.entries(p.attribution)) { assert.equal(key.length, 40); assert.equal(value.length, 200); }
});
test("attribution preserves source and UTM keys before less useful keys", async () => {
  const h = harness();
  const attribution = Object.fromEntries([
    ...Array.from({ length: 8 }, (_, index) => [`first_touch_${index}`, "first"]),
    ...Array.from({ length: 8 }, (_, index) => [`last_touch_${index}`, "last"]),
    ["utm_campaign", "campaign"],
    ["utm_source", "newsletter"],
    ["source", "site:quick-capture"],
    ["referrer", "https://example.test/"],
  ]);
  assert.equal((await h.post({ ...input, attribution })).status, 200);
  const kept = h.calls[0].body.payload.attribution;
  assert.equal(Object.keys(kept).length, 12);
  assert.deepEqual(Object.keys(kept).slice(0, 4), ["source", "utm_campaign", "utm_source", "referrer"]);
  assert.equal(kept.source, "site:quick-capture");
  assert.equal(kept.utm_campaign, "campaign");
});
test("all cut strings sent to the event service are well formed", async () => {
  const h = harness();
  const idee = `${"a".repeat(299)}😀`;
  const entreprise = `${"a".repeat(119)}😀`;
  const pageOrigine = `${"a".repeat(199)}😀`;
  const source = `${"a".repeat(79)}😀`;
  const attributionKey = `${"a".repeat(39)}😀`;
  const attributionValue = `${"a".repeat(199)}😀`;
  assert.equal((await h.post({ ...input, idee, entreprise, pageOrigine, source,
    attribution: { [attributionKey]: attributionValue } })).status, 200);
  const rawBody = h.calls[0].rawBody;
  const payload = JSON.parse(rawBody).payload;
  assert.equal(payload.idee.isWellFormed(), true);
  assert.equal(payload.entreprise.isWellFormed(), true);
  assert.equal(payload.page_origine.isWellFormed(), true);
  assert.equal(payload.source.isWellFormed(), true);
  assert.equal(Object.keys(payload.attribution)[0].isWellFormed(), true);
  assert.equal(Object.values(payload.attribution)[0].isWellFormed(), true);
  assert.doesNotMatch(rawBody, /\\u[dD][89aAbB][0-9a-fA-F]{2}/);
});
test("serialized UTF-8 payload stays strictly below 6000 bytes, attribution is cut first", async () => {
  for (const char of ["界", "\u0000"]) {
    const h = harness();
    await h.post({ ...input, email: `${char.repeat(248)}@a.fr`, idee: char.repeat(300), entreprise: char.repeat(120),
      pageOrigine: char.repeat(200), source: char.repeat(80),
      attribution: Object.fromEntries(Array.from({ length: 12 }, (_, i) => [String(i), char.repeat(200)])),
    });
    const p = h.calls[0].body.payload;
    assert.ok(Buffer.byteLength(JSON.stringify(p), "utf8") < 6000);
    assert.ok(Object.keys(p.attribution).length < 12);
    if (char === "\u0000") { assert.equal(Object.keys(p.attribution).length, 0); assert.equal(p.idee.length, 300); }
    else assert.equal(p.idee.length, 300);
  }
});
test("malformed JSON, invalid email, too long email and unknown interest keep 400 with zero calls", async () => {
  for (const body of ["{", "null", "[]", {}, { email: 123 }, { email: "bad" }, { ...input, email: `${"e".repeat(250)}@a.fr` }, { ...input, interet: "unknown" }]) {
    const h = harness();
    assert.equal((await h.post(body)).status, 400);
    assert.equal(h.calls.length, 0);
  }
});
test("optional empty values are omitted and missing optional inputs use defaults", async () => {
  const h = harness();
  assert.equal((await h.post({ email: input.email, entreprise: "  ", idee: "  " })).status, 200);
  const p = h.calls[0].body.payload;
  assert.equal(p.interet, "full-os"); assert.equal(p.lang, "en");
  assert.equal(p.source, "site:quick-capture");
  assert.equal(p.suspect, false); assert.equal(p.ouvert_appel, false);
  assert.equal(Object.hasOwn(p, "idee"), false); assert.equal(Object.hasOwn(p, "entreprise"), false);
  assert.match(p.submission_id, uuid);
});
