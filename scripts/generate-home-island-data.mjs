import { readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const source = resolve(root, "docs/accueil-ile-2026-12-16");
const target = resolve(root, "src/system");

const texts = JSON.parse(await readFile(resolve(source, "textes.json"), "utf8"));
const svg = await readFile(resolve(source, "source/ile.svg"), "utf8");
const paths = [...svg.matchAll(/\bd="([^"]*)"/g)].map(([, value]) => value);

await writeFile(
  resolve(target, "home-island-texts.generated.ts"),
  `/* Generated from docs/accueil-ile-2026-12-16/textes.json. Do not edit by hand. */\n` +
    `export const HOME_ISLAND_TEXTS = ${JSON.stringify(texts, null, 2)} as const;\n` +
    `export type HomeIslandTextLocale = keyof typeof HOME_ISLAND_TEXTS;\n` +
    `export type HomeIslandTextKey = keyof (typeof HOME_ISLAND_TEXTS)[HomeIslandTextLocale];\n`,
);

await writeFile(
  resolve(target, "home-island-svg.generated.ts"),
  `/* Generated from docs/accueil-ile-2026-12-16/source/ile.svg. Do not edit by hand. */\n` +
    `export const HOME_ISLAND_SVG = ${JSON.stringify(svg)};\n` +
    `export const HOME_ISLAND_PATHS = ${JSON.stringify(paths, null, 2)} as const;\n`,
);
