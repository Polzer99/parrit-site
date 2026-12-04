#!/usr/bin/env node
import { writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

import { OFFRES, PILIERS, numericFacts } from "./journal-machine-gates.mjs";
import { researchInPasses, safeResearchError, verifiedMaterial } from "./journal-machine-research.mjs";

const DEFAULT_MODEL = "deepseek/deepseek-v4-flash";

function usage() {
  return "usage: node scripts/journal-recherche.mjs --question <question> [--pilier <pilier>] [--offre <offre>] [--out <fichier.json>]";
}

export function parseResearchArgs(args) {
  const values = {};
  for (let index = 0; index < args.length; index += 1) {
    const flag = args[index];
    if (!['--question', '--pilier', '--offre', '--out'].includes(flag) || !args[index + 1] || args[index + 1].startsWith('--')) throw new Error(usage());
    if (values[flag]) throw new Error(usage());
    values[flag] = args[++index];
  }
  const question = values['--question']?.trim();
  if (!question) throw new Error(usage());
  if (values['--pilier'] && !PILIERS.includes(values['--pilier'])) throw new Error(`--pilier invalide (attendu : ${PILIERS.join(', ')})`);
  if (values['--offre'] && !OFFRES.includes(values['--offre'])) throw new Error(`--offre invalide (attendu : ${OFFRES.join(', ')})`);
  return { question, pilier: values['--pilier'], offre: values['--offre'], out: values['--out'] };
}

function budgetFrom(env) {
  const value = env.JOURNAL_COUT_MAX_USD ?? "0.10";
  if (!/^\d+(?:\.\d{1,4})?$/u.test(value) || Number(value) <= 0) throw new Error("JOURNAL_COUT_MAX_USD invalide");
  return Number(value);
}

function openRouterResearch({ apiKey, fetchImpl, budget, model, now }) {
  let cost = 0;
  return {
    async ask(_role, messages, extra) {
      if (cost >= budget) throw new Error("plafond de coût atteint");
      const signal = AbortSignal.timeout(90_000);
      const response = await fetchImpl("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model, messages, ...extra }),
        signal,
      });
      if (!response.ok) throw Object.assign(new Error(`OpenRouter HTTP ${response.status}`), { status: response.status });
      const result = await response.json();
      const callCost = result?.usage?.cost;
      if (typeof callCost !== "number" || !Number.isFinite(callCost) || callCost < 0) throw new Error("usage.cost absent ou invalide");
      cost += callCost;
      if (cost > budget) throw new Error("plafond de coût atteint");
      const message = result.choices?.[0]?.message;
      if (!message || typeof message.content !== "string") throw new Error("réponse de recherche invalide");
      return message;
    },
    cost: () => cost,
    date: () => now().toISOString().slice(0, 10),
  };
}

export async function runResearch({ question, pilier, offre, apiKey, fetchImpl = fetch, env = process.env, now = () => new Date(), sourceOptions = {}, diagnostics = {} }) {
  if (!apiKey) {
    const error = new Error("OPENROUTER_API_KEY manquante : la recherche nécessite cette variable d'environnement");
    error.exitCode = 2;
    throw error;
  }
  const client = openRouterResearch({ apiKey, fetchImpl, budget: budgetFrom(env), model: env.JOURNAL_MODELE_RECHERCHE || DEFAULT_MODEL, now });
  const topic = { requete: question, angle_local: false, ...(pilier ? { pilier } : {}), ...(offre ? { offre } : {}) };
  const candidates = await researchInPasses({ ask: client.ask, topic, today: client.date(), diagnostics });
  const accepted = await verifiedMaterial(candidates, { fetchImpl, today: client.date(), ...sourceOptions }, diagnostics);
  return {
    question,
    ...(pilier ? { pilier } : {}),
    ...(offre ? { offre } : {}),
    date_recherche: client.date(),
    sources: accepted.map(source => ({ title: source.title, url: source.url, date: source.published_at, publisher: source.author, extraits: source.facts, faits_chiffres: [...new Set(source.facts.flatMap(fact => numericFacts(fact, "fr", true)))] })),
    refus: (diagnostics.sources_ecartees ?? []).map(source => ({ url: source.url, motif: source.motif })),
    cout_usd: client.cost(),
  };
}

export async function main(args = process.argv.slice(2), options = {}) {
  let input;
  try { input = parseResearchArgs(args); }
  catch (error) { (options.error ?? console.error)(error.message); return 2; }
  try {
    const brief = await runResearch({ ...input, apiKey: options.env?.OPENROUTER_API_KEY ?? process.env.OPENROUTER_API_KEY, fetchImpl: options.fetchImpl, env: options.env ?? process.env, now: options.now, sourceOptions: options.sourceOptions });
    const output = `${JSON.stringify(brief, null, 2)}\n`;
    if (input.out) writeFileSync(path.resolve(input.out), output, "utf8");
    else (options.output ?? process.stdout.write.bind(process.stdout))(output);
    return 0;
  } catch (error) {
    (options.error ?? console.error)(safeResearchError(error));
    return error.exitCode ?? 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().then(code => { process.exitCode = code; });
}
