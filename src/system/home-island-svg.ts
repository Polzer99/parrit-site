import { HOME_ISLAND_SVG } from "./home-island-svg.generated";

const FORBIDDEN_SVG = /<script\b|\bon[a-z]+\s*=|<foreignObject\b|javascript:|\bhref\s*=/i;

function escapeXmlText(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

export function assertSafeIslandSvg(svg: string) {
  if (FORBIDDEN_SVG.test(svg)) {
    throw new Error("Unsafe construct in the generated island SVG");
  }
}

export function localizeIslandSvg(labels: Readonly<Record<string, string>>) {
  assertSafeIslandSvg(HOME_ISLAND_SVG);
  return HOME_ISLAND_SVG.replace(
    /(<text\b[^>]*>)([^<]*)(<\/text>)/g,
    (_match, opening: string, label: string, closing: string) =>
      `${opening}${escapeXmlText(labels[label] ?? label)}${closing}`,
  );
}
