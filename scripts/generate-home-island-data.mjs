import { readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const source = resolve(root, "docs/accueil-ile-2026-12-16");
const target = resolve(root, "src/system");

export function generateHomeIslandModules(texts, svg) {
  return {
    texts:
      `/* Generated from docs/accueil-ile-2026-12-16/textes.json. Do not edit by hand. */\n` +
      `export const HOME_ISLAND_TEXTS = ${JSON.stringify(texts, null, 2)} as const;\n`,
    svg:
      `/* Generated from docs/accueil-ile-2026-12-16/source/ile.svg. Do not edit by hand. */\n` +
      `export const HOME_ISLAND_SVG = ${JSON.stringify(svg)};\n`,
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const texts = JSON.parse(await readFile(resolve(source, "textes.json"), "utf8"));
  const svg = await readFile(resolve(source, "source/ile.svg"), "utf8");
  const generated = generateHomeIslandModules(texts, svg);
  await writeFile(resolve(target, "home-island-texts.generated.ts"), generated.texts);
  await writeFile(resolve(target, "home-island-svg.generated.ts"), generated.svg);
}
