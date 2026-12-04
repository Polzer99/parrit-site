#!/usr/bin/env node
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { JOURNAL_CLIENT_NAMES } from "./lib/public-clients.mjs";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const FORBIDDEN_DASH = /[—–]/u;
const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/;
const wordCount = (value) => value.trim().split(/\s+/u).filter(Boolean).length;
const dateIsValid = (value) => typeof value === "string" && ISO_DATE.test(value)
  && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;

function parseScalar(value) {
  const trimmed = value.trim();
  if (/^(?:true|false)$/u.test(trimmed)) return trimmed === "true";
  if ((trimmed.startsWith('"') && trimmed.endsWith('"')) || (trimmed.startsWith("'") && trimmed.endsWith("'"))) return trimmed.slice(1, -1);
  return trimmed;
}

// Journal frontmatter deliberately uses the constrained YAML subset emitted by the publisher.
export function parseJournalFile(raw, filename = "article.mdx") {
  const match = raw.match(FRONTMATTER);
  if (!match) throw new Error(`${filename}: frontmatter absent`);
  const lines = match[1].split(/\r?\n/u);
  const data = {};
  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    if (!line.trim() || line.trimStart().startsWith("#")) continue;
    const scalar = line.match(/^([A-Za-z][A-Za-z0-9]*):\s*(.*)$/u);
    if (!scalar) continue;
    const [, key, value] = scalar;
    if (value === "") {
      const nested = [];
      while (index + 1 < lines.length && /^\s+/u.test(lines[index + 1])) nested.push(lines[++index]);
      data[key] = nested;
    } else data[key] = parseScalar(value);
  }
  return { data, content: match[2].trim() };
}

function nestedObjects(lines) {
  const items = [];
  let current;
  for (const line of lines) {
    const item = line.match(/^\s*-\s+([A-Za-z][A-Za-z0-9]*):\s*(.*)$/u);
    if (item) {
      current = { [item[1]]: parseScalar(item[2]) };
      items.push(current);
      continue;
    }
    const property = line.match(/^\s+([A-Za-z][A-Za-z0-9]*):\s*(.*)$/u);
    if (property && current) current[property[1]] = parseScalar(property[2]);
  }
  return items;
}

function nestedObject(lines) {
  return Object.fromEntries(lines.flatMap(line => {
    const property = line.match(/^\s+([A-Za-z][A-Za-z0-9]*):\s*(.*)$/u);
    return property ? [[property[1], parseScalar(property[2])]] : [];
  }));
}

function visibleParagraphs(content) {
  return content.replace(/^##\s+.*$/gmu, "").split(/\n\s*\n/u).map(value => value.trim()).filter(Boolean);
}

function listMdxFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) return listMdxFiles(target);
    return entry.isFile() && entry.name.endsWith(".mdx") ? [target] : [];
  });
}

function includesName(text, name) {
  return new RegExp(`(?<![\\p{L}\\p{N}_])${name.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&")}(?![\\p{L}\\p{N}_])`, "iu").test(text);
}

export function lintArticle({ raw, filename, locale, forbiddenPhrases, knownClients = JOURNAL_CLIENT_NAMES }) {
  const errors = [];
  let parsed;
  try { parsed = parseJournalFile(raw, filename); } catch (error) { return [error.message]; }
  const { data, content } = parsed;
  if (data.status === "draft" || data.draft === true) return errors;
  const requiredStrings = ["title", "description", "date", "updatedAt", "slug", "question", "reviewedBy", "reviewedAt"];
  for (const field of requiredStrings) if (typeof data[field] !== "string" || !data[field].trim()) errors.push(`règle 1: ${field} manquant ou invalide`);
  if (typeof data.title === "string" && data.title.length > 90) errors.push("règle 1: title dépasse 90 caractères");
  if (typeof data.description !== "string" || data.description.length < 60 || data.description.length > 160) errors.push("règle 1: description doit contenir 60 à 160 caractères");
  if (!dateIsValid(data.date) || !dateIsValid(data.updatedAt) || data.updatedAt < data.date) errors.push("règle 1: date ou updatedAt invalide");
  if (!dateIsValid(data.reviewedAt)) errors.push("règle 1: reviewedAt invalide");
  const author = Array.isArray(data.author) ? nestedObject(data.author) : undefined;
  if (!author?.name || !author.role) errors.push("règle 1: author doit contenir name et role");
  const sources = Array.isArray(data.sources) ? nestedObjects(data.sources) : [];
  if (sources.length < 3 || sources.length > 8 || sources.some(source => !source.title || !/^https:\/\//u.test(source.url ?? "") || !dateIsValid(source.date))) errors.push("règle 1: sources doit contenir 3 à 8 entrées title, url https et date ISO");
  const image = Array.isArray(data.image) ? nestedObject(data.image) : undefined;
  if (!image?.src || !image.alt) errors.push("règle 8: image doit contenir src et alt non vide");
  else if (!image.src.startsWith("/")) errors.push("règle 1: image.src doit commencer par /");
  if (locale === "fr" && (typeof data.translationOf !== "string" || !data.translationOf.trim())) errors.push("règle 1: translationOf manquant pour la traduction");
  if (FORBIDDEN_DASH.test(raw)) errors.push("règle 2: tiret cadratin ou demi-cadratin interdit");
  if (locale === "en" && /\s:/u.test(content)) errors.push("règle 3: espace avant deux-points interdite en anglais");
  const paragraphs = visibleParagraphs(content);
  const intro = paragraphs[0] ?? "";
  const introWords = wordCount(intro);
  if (introWords < 40 || introWords > 80 || !/\d/u.test(intro)) errors.push("règle 4: chapô doit faire 40 à 80 mots et contenir un chiffre");
  const totalWords = wordCount(content.replace(/^##\s+/gmu, ""));
  if (totalWords < 600 || totalWords > 1000) errors.push("règle 5: corps doit faire 600 à 1 000 mots");
  const headings = content.match(/^##\s+.+$/gmu) ?? [];
  if (headings.length < 3 || headings.length > 5) errors.push("règle 1: corps doit contenir 3 à 5 intertitres de niveau 2");
  for (const phrase of forbiddenPhrases) if (content.toLocaleLowerCase().includes(phrase.toLocaleLowerCase())) errors.push(`règle 6: expression interdite « ${phrase} »`);
  for (const client of knownClients) if (includesName(content, client) && !sources.some(source => `${source.title} ${source.url}`.toLocaleLowerCase().includes(client.toLocaleLowerCase()))) errors.push(`règle 7: client « ${client} » absent des sources`);
  return errors;
}

function isFormat2(data) {
  return String(data.format ?? "") === "2";
}

function publicFile(root, src) {
  if (typeof src !== "string" || !src.startsWith("/") || src.includes("..") || src.includes("\\")) return false;
  const publicRoot = path.resolve(root, "public");
  const target = path.resolve(publicRoot, src.slice(1));
  return (target === publicRoot || target.startsWith(`${publicRoot}${path.sep}`)) && existsSync(target);
}

function bookingLinkInBody(content) {
  return [...content.matchAll(/\]\(([^\s)]+)(?:\s+[^)]*)?\)/gu)].some(([, destination]) => (
    /^https?:\/\/(?:[^/)\s]+\.)?(?:cal\.com|calendly\.com)(?:[/\s?#]|$)/iu.test(destination)
    || /^\/(?:fr\/)?rendez-vous(?:[/\s?#]|$)/iu.test(destination)
    || /^https?:\/\/(?:www\.)?parrit\.ai\/(?:fr\/)?rendez-vous(?:[/\s?#]|$)/iu.test(destination)
  ));
}

function format2MediaErrors({ data, content, root, slug }) {
  const errors = [];
  const image = Array.isArray(data.image) ? nestedObject(data.image) : undefined;
  if (!publicFile(root, image?.src)) {
    errors.push("règle 10: image.src doit pointer vers un fichier présent dans public/");
  }
  const schemaDirectories = new Set([slug, typeof data.translationOf === "string" ? data.translationOf : ""]);
  const bodyImages = [...content.matchAll(/!\[([^\]]*)\]\(([^\s)]+)(?:\s+[^)]*)?\)/gu)];
  const externalImage = bodyImages.some(([, , src]) => !src.startsWith("/"));
  const schema = bodyImages.find(([, alt, src]) => {
    const normalized = typeof src === "string" && src.startsWith("/") && !src.includes("..") && !src.includes("\\") ? src : "";
    const directory = normalized.match(/^\/journal\/([^/]+)\//u)?.[1];
    return directory && schemaDirectories.has(directory) && normalized.endsWith(".svg")
      && alt.trim().length >= 20 && publicFile(root, normalized);
  });
  if (!schema || externalImage) errors.push("règle 9: au moins un schéma SVG sous /journal/<slug>/ avec un alt descriptif");
  if (bookingLinkInBody(content)) {
    errors.push("règle 11: l'appel au rendez-vous est ajouté par le gabarit, pas dans le corps");
  }
  return errors;
}

function legacyBlockingErrors(errors) {
  return errors.filter(error => error.startsWith("règle 2:") || error.startsWith("règle 7:"));
}

function formatReport(lines) {
  return [
    "# Articles du Journal à mettre au format 2",
    "",
    "Rapport généré par `scripts/journal-lint.mjs`. Les articles ci-dessous restent publiés ; seules les règles 2 et 7 sont bloquantes tant qu'ils ne portent pas `format: 2`.",
    "",
    ...(lines.length ? lines.map(({ filename, errors }) => `- \`${filename}\` : ${errors.join(" ; ")}`) : ["Aucun article historique à mettre au format."]),
    "",
  ].join("\n");
}

export function lintJournal(root = process.cwd()) {
  const forbiddenPhrases = JSON.parse(readFileSync(path.join(root, "content/journal/lint-mots-interdits.json"), "utf8"));
  const journalRoot = path.join(root, "content/journal");
  const historicPath = path.join(journalRoot, "historiques.json");
  const historic = existsSync(historicPath) ? JSON.parse(readFileSync(historicPath, "utf8")) : { en: [], fr: [] };
  const articles = listMdxFiles(journalRoot).map(file => ({ file, raw: readFileSync(file, "utf8") }));
  const errors = [];
  const legacyReport = [];
  const publishedByLocaleAndSlug = new Map();
  for (const { file, raw } of articles) {
    const locale = path.dirname(file) === path.join(journalRoot, "fr") ? "fr" : "en";
    const filename = path.relative(root, file);
    const articleErrors = lintArticle({ raw, filename, locale, forbiddenPhrases });
    try {
      const { data } = parseJournalFile(raw, filename);
      if (data.status !== "draft" && data.draft !== true && typeof data.slug === "string") {
        const historical = Array.isArray(historic[locale]) && historic[locale].includes(data.slug);
        if (!historical && !isFormat2(data)) articleErrors.push("règle 1: format: 2 obligatoire pour un nouvel article");
        const files = publishedByLocaleAndSlug.get(`${locale}:${data.slug}`) ?? [];
        files.push(file);
        publishedByLocaleAndSlug.set(`${locale}:${data.slug}`, files);
        if (isFormat2(data)) articleErrors.push(...format2MediaErrors({ data, content: parseJournalFile(raw, filename).content, root, slug: data.slug }));
        if (!historical || isFormat2(data)) errors.push(...articleErrors.map(error => `${filename}: ${error}`));
        else {
          legacyReport.push({ filename, errors: articleErrors });
          errors.push(...legacyBlockingErrors(articleErrors).map(error => `${filename}: ${error}`));
        }
      }
    } catch {
      errors.push(...articleErrors.map(error => `${filename}: ${error}`));
    }
  }
  for (const [localeAndSlug, files] of publishedByLocaleAndSlug) if (files.length > 1) {
    const [, slug] = localeAndSlug.split(":", 2);
    for (const file of files) errors.push(`${path.relative(root, file)}: règle 1: slug publié dupliqué « ${slug} »`);
  }
  return errors;
}

export function writeJournalReport(root = process.cwd()) {
  const journalRoot = path.join(root, "content/journal");
  const forbiddenPhrases = JSON.parse(readFileSync(path.join(journalRoot, "lint-mots-interdits.json"), "utf8"));
  const historic = JSON.parse(readFileSync(path.join(journalRoot, "historiques.json"), "utf8"));
  const lines = listMdxFiles(journalRoot).flatMap(file => {
    const locale = path.dirname(file) === path.join(journalRoot, "fr") ? "fr" : "en";
    const { data } = parseJournalFile(readFileSync(file, "utf8"), file);
    if (data.status === "draft" || data.draft === true || String(data.format ?? "") === "2" || !historic[locale]?.includes(data.slug)) return [];
    return [{ filename: path.relative(root, file), errors: lintArticle({ raw: readFileSync(file, "utf8"), filename: path.relative(root, file), locale, forbiddenPhrases }) }];
  });
  writeFileSync(path.join(journalRoot, "A-METTRE-AU-FORMAT.md"), formatReport(lines), "utf8");
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  if (process.argv.includes("--report")) writeJournalReport();
  else {
  const errors = lintJournal();
  if (errors.length) { console.error(errors.join("\n")); process.exitCode = 1; }
  else console.log("Journal lint passed.");
  }
}
