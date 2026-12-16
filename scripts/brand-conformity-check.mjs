import { readFile, readdir } from "node:fs/promises";
import { extname, join, relative } from "node:path";
import cssColorNames from "color-name";

// Spec 2026-10-05 §1: exact, component-local third-party mockup declarations.
// No blanket file exemption: every other literal remains forbidden.
const CHAT_COLORS = new Set([
  "--chat-paper: rgb(255 255 255);", "--chat-ink: rgb(20 25 22);",
  "--chat-muted: rgb(70 80 72);", "--chat-wall: rgb(206 223 184);",
  "--chat-outgoing: rgb(226 255 198);", "--chat-chrome: rgb(243 244 243);",
  "--chat-green: rgb(35 112 53);", "--chat-avatar: rgb(0 110 130);",
]);
const isChatColor = (file, line) => file === "src/system/components/ProductScene.css" && CHAT_COLORS.has(line.trim());
const VENDOR = "src/system/brand-os.tokens.css";
// Accueil 16/12/2026, section 10 : ce module est une copie générée et vérifiée
// de ile.svg. Ses couleurs embarquées font partie de l'illustration, pas de la
// palette CSS du site. Le test accueil-ile vérifie sa reproduction exacte.
const GENERATED_ISLAND_SVG = "src/system/home-island-svg.generated.ts";
const RETIRED_HEX = new Set((
  "0A0B0C 131518 1A1D21 F1F2F3 FAFAFB 1268D9 0F56B3 84B5F5 68A4F3 2F82EE 4C93F0 E3EEFD D0E3FB 19293E DDE0E3 24282D 606366 8C8F92 55595E 9CA1A6 26282B C7CBCF 3A3F47 " +
  "6F757B 8C6A3F C44536 D1132F E10600 F6F2EB FEFDF9 FFFDFA"
).toLowerCase().split(" "));
const ROOTS = ["src/system", "src/app/(rev01)", "public/brand"];
// Standalone public/brand/*.svg files cannot consume CSS tokens. This exception
// applies only to the generic hex-location rule, never to the anti-red scan.
const HEX_OUTSIDE_TOKENS_EXCEPTIONS = [/^public\/brand\/[^/]+\.svg$/i];
const TEXT_EXTENSIONS = new Set([".css", ".html", ".js", ".jsx", ".json", ".md", ".mjs", ".txt", ".ts", ".tsx", ".svg"]);
const RED_CSS_NAMES = new Map([
  ["crimson", [220, 20, 60]],
  ["darkred", [139, 0, 0]],
  ["firebrick", [178, 34, 34]],
  ["indianred", [205, 92, 92]],
  ["lightcoral", [240, 128, 128]],
  ["lightsalmon", [255, 160, 122]],
  ["maroon", [128, 0, 0]],
  ["orangered", [255, 69, 0]],
  ["red", [255, 0, 0]],
  ["salmon", [250, 128, 114]],
  ["tomato", [255, 99, 71]],
]);
const COLOR_PROPERTY_PATTERN =
  /(?:\b(?:color|background(?:-color)?|backgroundColor|border(?:-[\w-]+)?|borderColor|outline(?:-color)?|outlineColor|fill|stroke|accent-color|caret-color|text-decoration-color|box-shadow|boxShadow|stop-color)|--[\w-]+)["']?\s*:\s*["']?([^;}"']+)/giu;
const SVG_COLOR_ATTRIBUTE_PATTERN = /\b(?:fill|stroke|stop-color|color)\s*=\s*(["'])(.*?)\1/giu;
const STYLE_ATTRIBUTE_PATTERN = /\bstyle\s*=\s*(["'])(.*?)\1/giu;
const violations = [];

async function filesUnder(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((entry) => {
      const path = join(directory, entry.name);
      return entry.isDirectory() ? filesUnder(path) : [path];
    }),
  );
  return nested.flat();
}

function report(file, line, rule, value) {
  violations.push(`${relative(process.cwd(), file)}:${line} [${rule}] ${value.trim()}`);
}

function isIslandMockupRadius(file, line, value) {
  if (file !== "src/system/single-page.css") return false;
  const radius = value.trim();
  return (radius === "99px" && line.startsWith(".island-home .btn{"))
    || (radius === "20px" && line.includes(".island-home .cal{"));
}

function isReddish([red, green, blue]) {
  return red > 90 && red >= 1.8 * green && red >= 1.8 * blue;
}

function hexToRgb(hex) {
  const value = hex.replace(/^#/, "");
  if (value.length <= 4) {
    return [...value.slice(0, 3)].map((digit) => parseInt(digit + digit, 16));
  }
  return [0, 2, 4].map((offset) => parseInt(value.slice(offset, offset + 2), 16));
}

function parseRgbChannels(value) {
  const channels = value
    .trim()
    .replace(/\s*\/\s*[^,)\s]+$/, "")
    .split(/[,\s]+/)
    .filter(Boolean)
    .slice(0, 3)
    .map((channel) => {
      if (channel.endsWith("%")) return Math.round(Number.parseFloat(channel) * 2.55);
      return Number.parseFloat(channel);
    });
  if (channels.length !== 3 || channels.some((channel) => !Number.isFinite(channel))) return null;
  return channels.map((channel) => Math.max(0, Math.min(255, Math.round(channel))));
}

function hslToRgb(hue, saturation, lightness) {
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const segment = (((hue % 360) + 360) % 360) / 60;
  const x = chroma * (1 - Math.abs((segment % 2) - 1));
  const [r1, g1, b1] =
    segment < 1 ? [chroma, x, 0] :
    segment < 2 ? [x, chroma, 0] :
    segment < 3 ? [0, chroma, x] :
    segment < 4 ? [0, x, chroma] :
    segment < 5 ? [x, 0, chroma] :
    [chroma, 0, x];
  const match = lightness - chroma / 2;
  return [r1, g1, b1].map((channel) => Math.round((channel + match) * 255));
}

function parseHslChannels(value) {
  const channels = value
    .trim()
    .replace(/\s*\/\s*[^,)\s]+$/, "")
    .split(/[,\s]+/)
    .filter(Boolean)
    .slice(0, 3);
  if (channels.length !== 3) return null;
  const hue = Number.parseFloat(channels[0].replace(/deg$/i, ""));
  const saturation = channels[1].endsWith("%") ? Number.parseFloat(channels[1]) / 100 : Number.parseFloat(channels[1]);
  const lightness = channels[2].endsWith("%") ? Number.parseFloat(channels[2]) / 100 : Number.parseFloat(channels[2]);
  if (![hue, saturation, lightness].every(Number.isFinite)) return null;
  return hslToRgb(hue, saturation, lightness);
}

function parseHwbChannels(value) {
  const channels = value
    .trim()
    .replace(/\s*\/\s*[^,)\s]+$/, "")
    .split(/[,\s]+/)
    .filter(Boolean)
    .slice(0, 3);
  if (channels.length !== 3) return null;
  const hue = Number.parseFloat(channels[0].replace(/deg$/i, ""));
  const whiteness = channels[1].endsWith("%") ? Number.parseFloat(channels[1]) / 100 : Number.parseFloat(channels[1]);
  const blackness = channels[2].endsWith("%") ? Number.parseFloat(channels[2]) / 100 : Number.parseFloat(channels[2]);
  if (![hue, whiteness, blackness].every(Number.isFinite)) return null;
  const [red, green, blue] = hslToRgb(hue, 1, 0.5).map((channel) => channel / 255);
  const total = whiteness + blackness;
  if (total >= 1) {
    const gray = whiteness / total;
    return [gray, gray, gray].map((channel) => Math.round(channel * 255));
  }
  return [red, green, blue].map((channel) => Math.round((channel * (1 - whiteness - blackness) + whiteness) * 255));
}

function parseSrgbChannels(value) {
  const channels = value
    .trim()
    .replace(/\s*\/\s*[^,)\s]+$/, "")
    .split(/[,\s]+/)
    .filter(Boolean)
    .slice(0, 3)
    .map((channel) => {
      if (channel.endsWith("%")) return Number.parseFloat(channel) * 2.55;
      const numeric = Number.parseFloat(channel);
      return numeric <= 1 ? numeric * 255 : numeric;
    });
  if (channels.length !== 3 || channels.some((channel) => !Number.isFinite(channel))) return null;
  return channels.map((channel) => Math.max(0, Math.min(255, Math.round(channel))));
}

function colorValueContexts(line) {
  const contexts = [];
  for (const match of line.matchAll(COLOR_PROPERTY_PATTERN)) {
    contexts.push(match[1]);
  }
  for (const match of line.matchAll(SVG_COLOR_ATTRIBUTE_PATTERN)) {
    contexts.push(match[2]);
  }
  for (const match of line.matchAll(STYLE_ATTRIBUTE_PATTERN)) {
    for (const declaration of match[2].matchAll(COLOR_PROPERTY_PATTERN)) {
      contexts.push(declaration[1]);
    }
  }
  return contexts;
}

function reportReddishColors(file, line, lineNumber, allowModernSpaces) {
  for (const match of line.matchAll(/#([\da-f]{8}|[\da-f]{6}|[\da-f]{4}|[\da-f]{3})\b/gi)) {
    const rgb = hexToRgb(match[0]);
    if (isReddish(rgb)) report(file, lineNumber, "reddish color", match[0]);
  }

  for (const match of line.matchAll(/\brgba?\(\s*([^)]+)\)/gi)) {
    const rgb = parseRgbChannels(match[1]);
    if (rgb && isReddish(rgb)) report(file, lineNumber, "reddish color", match[0]);
  }

  for (const match of line.matchAll(/\bhsla?\(\s*([^)]+)\)/gi)) {
    const rgb = parseHslChannels(match[1]);
    if (rgb && isReddish(rgb)) report(file, lineNumber, "reddish color", match[0]);
  }

  for (const match of line.matchAll(/\bhwb\(\s*([^)]+)\)/gi)) {
    const rgb = parseHwbChannels(match[1]);
    if (rgb && isReddish(rgb)) report(file, lineNumber, "reddish color", match[0]);
  }

  for (const match of line.matchAll(/\bcolor\(\s*srgb\s+([^)]+)\)/gi)) {
    const rgb = parseSrgbChannels(match[1]);
    if (rgb && isReddish(rgb)) report(file, lineNumber, "reddish color", match[0]);
  }

  for (const match of line.matchAll(/\b(?:oklch|oklab|lab|lch)\(\s*[^)]+\)/gi)) {
    if (!allowModernSpaces) report(file, lineNumber, "modern color space outside tokens.css", match[0]);
  }

  for (const context of colorValueContexts(line)) {
    for (const match of context.matchAll(/(?<![\p{L}-])(?:crimson|darkred|firebrick|indianred|lightcoral|lightsalmon|maroon|orangered|red|salmon|tomato)(?![\p{L}-])/giu)) {
      const rgb = RED_CSS_NAMES.get(match[0].toLowerCase());
      if (rgb && isReddish(rgb)) report(file, lineNumber, "reddish color", match[0]);
    }
  }
}

for (const root of ROOTS) {
  for (const file of await filesUnder(root)) {
    if (!TEXT_EXTENSIONS.has(extname(file))) continue;
    const source = await readFile(file, "utf8");
    const lines = source.split(/\r?\n/);

    lines.forEach((line, index) => {
      const lineNumber = index + 1;
      if (file !== VENDOR && file !== GENERATED_ISLAND_SVG && !HEX_OUTSIDE_TOKENS_EXCEPTIONS.some((pattern) => pattern.test(file))) {
        const hex = line.match(/#[\da-f]{3,8}\b/i);
        if (hex) report(file, lineNumber, "hex outside brand-os.tokens.css", hex[0]);
      }

      const radius = line.match(/border-radius\s*:\s*([^;]+)/i);
      // Canon: radius 0 everywhere EXCEPT phone mockups — such lines carry "mockup" inline.
      if (radius && !/mockup/i.test(line) && !isIslandMockupRadius(file, line, radius[1]) && !/^0(?:px|rem|em|%)?$/i.test(radius[1].trim())) {
        report(file, lineNumber, "border-radius", radius[1]);
      }

      if (/(?:linear|radial)-gradient\s*\(/i.test(line)) {
        report(file, lineNumber, "gradient", line);
      }

      const shadow = line.match(/box-shadow\s*:\s*([^;]+)/i);
      const instrumentShadow = "0 40px 80px -40px color-mix(in srgb, var(--ink) 40%, transparent)";
      if (shadow && shadow[1].trim() !== instrumentShadow) {
        report(file, lineNumber, "box-shadow", shadow[1]);
      }

      const banned = line.match(/\b(?:unlock|revolutionize|supercharge|AI-powered|cutting-edge)\b/i);
      if (banned) report(file, lineNumber, "PC-10 banned word", banned[0]);
    });
  }
}

const NO_RED_ROOTS = ["src", "public"];
const NO_RED_EXCEPTIONS = [
  "archive/camp-costa-rica/",
];

for (const root of NO_RED_ROOTS) {
  for (const file of await filesUnder(root)) {
    const relativeFile = relative(process.cwd(), file);
    if (NO_RED_EXCEPTIONS.some((prefix) => relativeFile.startsWith(prefix))) continue;
    const bytes = await readFile(file);
    if (bytes.includes(0)) continue; // Binary assets are covered by pixel QA.
    const lines = bytes.toString("utf8").split(/\r?\n/);
    lines.forEach((line, index) => {
      if (file.startsWith("src/")) {
        for (const match of line.matchAll(/#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{4}|[\da-f]{3})\b/gi)) {
          const hex = match[0].slice(1).toLowerCase();
          const expanded = hex.length <= 4 ? [...hex.slice(0, 3)].map((digit) => digit + digit).join("") : hex.slice(0, 6);
          if (RETIRED_HEX.has(expanded)) report(file, index + 1, "retired palette", match[0]);
          if (file !== VENDOR && file !== GENERATED_ISLAND_SVG) report(file, index + 1, "hex outside brand-os.tokens.css", match[0]);
        }
        // No alternative literal spelling may bypass the single palette source.
        if (file !== VENDOR && file !== GENERATED_ISLAND_SVG && !isChatColor(file, line)) {
          const literal = line.match(/\b(?:rgba?|hsla?|hwb|oklch|oklab|lab|lch|color)\(\s*[^)]+\)/i);
          if (literal) report(file, index + 1, "literal color outside brand-os.tokens.css", literal[0]);
          for (const context of colorValueContexts(line)) {
            for (const match of context.matchAll(/(?<![\w-])[a-z]+(?![\w-])/gi)) {
              if (Object.hasOwn(cssColorNames, match[0].toLowerCase())) {
                report(file, index + 1, "literal color outside brand-os.tokens.css", match[0]);
              }
            }
          }
        }
      }
      if (file !== VENDOR && file !== GENERATED_ISLAND_SVG) reportReddishColors(file, line, index + 1, false);
    });
  }
}


if (violations.length > 0) {
  console.error("Brand conformity failed:\n" + violations.map((item) => `- ${item}`).join("\n"));
  process.exit(1);
}

console.log(`Brand conformity passed (${ROOTS.join(", ")}; no reddish colors in src/ or public text assets).`);
