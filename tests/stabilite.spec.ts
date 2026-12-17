import { readFile } from "node:fs/promises";
import { CAL_LINK_COMMISSION, CAL_LINK_COMMISSION_EN } from "../site.config";
import { allFontsLoaded, rangesStayWithin, type MeasuredRange } from "./helpers/quality-measurements";
import { test, expect } from "./network-deny.setup";

const BASE = process.env.QA_BASE_URL ?? "http://127.0.0.1:3210";
const VIEWPORTS = [
  { width: 1440, height: 800 },
  { width: 1280, height: 720 },
  { width: 800, height: 1100 },
  { width: 390, height: 844 },
] as const;
const FONT_FILES = ["GeneralSans-Regular.woff2", "GeneralSans-Medium.woff2", "GeneralSans-Semibold.woff2"] as const;
const local = (locale: "fr" | "en") => new URL(locale === "fr" ? "/fr" : "/", BASE).href;

type FontSample = { family: string; weight: string; size: string; text: string; loaded: boolean };
type PageStability = {
  heights: Record<string, MeasuredRange>;
  document: MeasuredRange;
  shifts: number;
  samples: number;
  nodesStable: boolean;
  stop: () => void;
};

declare global {
  interface Window {
    islandFirstHeadingFonts: Promise<FontSample[]>;
    islandFontStability: { top: MeasuredRange; height: MeasuredRange; shifts: number; stop: () => void };
    islandPageStability: PageStability;
  }
}

test.use({ serviceWorkers: "block" });

for (const locale of ["fr", "en"] as const) for (const viewport of VIEWPORTS) {
  test(`General Sans couvre chaque graisse du titre au FCP ${locale} ${viewport.width}`, async ({ page }, testInfo) => {
    await page.setViewportSize(viewport);
    await page.route("**/embed/embed.js", route => route.fulfill({ contentType: "application/javascript", body: "/* Calendrier hors écran. */" }));
    await page.addInitScript(() => {
      window.islandFirstHeadingFonts = new Promise(resolve => {
        const observer = new PerformanceObserver(list => {
          if (!list.getEntries().some(entry => entry.name === "first-contentful-paint")) return;
          observer.disconnect();
          const byWeight = new Map<string, FontSample>();
          for (const node of document.querySelectorAll<HTMLElement>(".island-home .hero h1, .island-home .hero h1 *")) {
            if (!node.textContent?.trim()) continue;
            const style = getComputedStyle(node);
            if (byWeight.has(style.fontWeight)) continue;
            const family = style.fontFamily.split(",")[0].replace(/[\"']/g, "").trim();
            byWeight.set(style.fontWeight, {
              family,
              weight: style.fontWeight,
              size: style.fontSize,
              text: node.textContent,
              loaded: document.fonts.check(`${style.fontWeight} ${style.fontSize} "${family}"`, node.textContent),
            });
          }
          resolve([...byWeight.values()]);
        });
        observer.observe({ type: "paint", buffered: true });
      });
    });
    await page.goto(local(locale), { waitUntil: "domcontentloaded" });
    const samples = await page.evaluate(() => window.islandFirstHeadingFonts);
    await testInfo.attach("polices-premier-affichage.json", { body: JSON.stringify(samples, null, 2), contentType: "application/json" });
    expect(samples.length).toBeGreaterThan(0);
    expect(samples.map(sample => sample.weight).sort()).toEqual(["500"]);
    expect(samples.every(sample => sample.family === "General Sans")).toBe(true);
    expect(allFontsLoaded(samples), "chaque graisse réellement utilisée par le titre est chargée au FCP").toBe(true);
  });

  test(`titre stable pendant les trois requêtes de fontes ${locale} ${viewport.width}`, async ({ page }, testInfo) => {
    await page.setViewportSize(viewport);
    await page.route("**/embed/embed.js", route => route.fulfill({ contentType: "application/javascript", body: "/* Calendrier hors écran. */" }));
    let releaseFonts = () => {};
    const fontGate = new Promise<void>(resolve => { releaseFonts = resolve; });
    const fontRequests: string[] = [];
    await page.route("**/fonts/rev02/GeneralSans-*.woff2", async route => {
      const url = new URL(route.request().url());
      expect(["localhost", "127.0.0.1"]).toContain(url.hostname);
      expect(url.pathname).toMatch(/^\/fonts\/rev02\/GeneralSans-(Regular|Medium|Semibold)\.woff2$/);
      fontRequests.push(url.pathname.split("/").at(-1) ?? "");
      const body = await readFile(`public${url.pathname}`);
      await fontGate;
      await route.fulfill({ contentType: "font/woff2", body });
    });
    try {
      await page.goto(local(locale), { waitUntil: "domcontentloaded" });
      const title = page.locator(".island-home .hero h1");
      await expect(title).toBeVisible();
      await expect.poll(() => [...new Set(fontRequests)].sort()).toEqual([...FONT_FILES].sort());
      const titleFonts = await title.evaluate(node => {
        const byWeight = new Map<string, { weight: string; size: string; text: string }>();
        for (const element of [node, ...node.querySelectorAll<HTMLElement>("*")]) {
          if (!element.textContent?.trim()) continue;
          const style = getComputedStyle(element);
          if (!byWeight.has(style.fontWeight)) byWeight.set(style.fontWeight, { weight: style.fontWeight, size: style.fontSize, text: element.textContent });
        }
        return [...byWeight.values()];
      });
      expect(titleFonts.length).toBeGreaterThan(0);
      for (const font of titleFonts) {
        expect(await page.evaluate(item => document.fonts.check(`${item.weight} ${item.size} "General Sans"`, item.text), font), `${font.weight} doit être absente avant libération`).toBe(false);
      }
      await page.evaluate(() => {
        const heading = document.querySelector<HTMLElement>(".island-home .hero h1");
        if (!heading) throw new Error("Titre de l’accueil absent");
        const box = heading.getBoundingClientRect();
        const state = window.islandFontStability = {
          top: { min: box.top, max: box.top },
          height: { min: box.height, max: box.height },
          shifts: 0,
          stop: () => {},
        };
        const observer = new PerformanceObserver(list => {
          for (const entry of list.getEntries()) {
            const shift = entry as PerformanceEntry & { hadRecentInput: boolean; value: number };
            if (!shift.hadRecentInput) state.shifts += shift.value;
          }
        });
        observer.observe({ type: "layout-shift", buffered: true });
        let frame = 0;
        const sample = () => {
          const current = heading.getBoundingClientRect();
          state.top.min = Math.min(state.top.min, current.top);
          state.top.max = Math.max(state.top.max, current.top);
          state.height.min = Math.min(state.height.min, current.height);
          state.height.max = Math.max(state.height.max, current.height);
          frame = requestAnimationFrame(sample);
        };
        sample();
        state.stop = () => { cancelAnimationFrame(frame); observer.disconnect(); };
      });
      releaseFonts();
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
      for (const font of titleFonts) {
        expect(await page.evaluate(item => document.fonts.check(`${item.weight} ${item.size} "General Sans"`, item.text), font), `${font.weight} doit être chargée après libération`).toBe(true);
      }
      const result = await page.evaluate(() => {
        const { stop, ...result } = window.islandFontStability;
        stop();
        return result;
      });
      await testInfo.attach("polices-lentes.json", { body: JSON.stringify({ fontRequests, ...result }, null, 2), contentType: "application/json" });
      expect(rangesStayWithin({ top: result.top, height: result.height }, 1), "position et hauteur du titre restent dans 1 px").toBe(true);
      expect(result.shifts).toBeLessThanOrEqual(.01);
    } finally {
      releaseFonts();
    }
  });

  test(`sections et document stables image par image ${locale} ${viewport.width}×${viewport.height}`, async ({ page }, testInfo) => {
    test.setTimeout(180_000);
    const link = locale === "fr" ? CAL_LINK_COMMISSION : CAL_LINK_COMMISSION_EN;
    const sdk = await readFile("node_modules/@calcom/embed-core/dist/embed/embed.js", "utf8");
    await page.route("**/embed/embed.js", route => {
      expect(new URL(route.request().url()).hostname).toBe("app.cal.com");
      return route.fulfill({ contentType: "application/javascript", body: sdk });
    });
    let calendarRequests = 0;
    await page.route("**/embed?**", route => {
      const url = new URL(route.request().url());
      expect(url.hostname).toBe("app.cal.com");
      expect(url.pathname).toBe(`/${link}/embed`);
      calendarRequests += 1;
      // 620 px est la hauteur du fixture de redimensionnement différé introduit par 35cabf8 :
      // elle exerce le message Cal après 1 500 ms, sans prétendre mesurer le calendrier réel.
      return route.fulfill({
        contentType: "text/html",
        body: `<!doctype html><html><head><style>html,body{margin:0}main{height:620px}</style></head><body><main>Calendrier local</main><script>
          const send=(type,data={})=>parent.postMessage({fullType:"CAL:commission:"+type,data},"*");
          send("__iframeReady");setTimeout(()=>{send("__dimensionChanged",{iframeHeight:620});send("linkReady")},1500);
        </script></body></html>`,
      });
    });
    await page.setViewportSize(viewport);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto(local(locale));
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => {
      const sections = [...document.querySelectorAll<HTMLElement>("main.island-home > section")];
      const keys = sections.map((section, index) => `${index}:${section.id || section.classList.item(0)}`);
      const range = (value: number): MeasuredRange => ({ min: value, max: value });
      const state: PageStability = window.islandPageStability = {
        heights: Object.fromEntries(sections.map((section, index) => [keys[index], range(section.getBoundingClientRect().height)])),
        document: range(document.documentElement.scrollHeight),
        shifts: 0,
        samples: 0,
        nodesStable: true,
        stop: () => {},
      };
      const update = (target: MeasuredRange, value: number) => {
        target.min = Math.min(target.min, value);
        target.max = Math.max(target.max, value);
      };
      const observer = new PerformanceObserver(list => {
        for (const entry of list.getEntries()) {
          const shift = entry as PerformanceEntry & { hadRecentInput: boolean; value: number };
          if (!shift.hadRecentInput) state.shifts += shift.value;
        }
      });
      observer.observe({ type: "layout-shift", buffered: true });
      let frame = 0;
      const sample = () => {
        const current = [...document.querySelectorAll<HTMLElement>("main.island-home > section")];
        if (current.length !== sections.length || current.some((section, index) => section !== sections[index])) state.nodesStable = false;
        current.forEach((section, index) => {
          const target = state.heights[keys[index]];
          if (target) update(target, section.getBoundingClientRect().height);
        });
        update(state.document, document.documentElement.scrollHeight);
        state.samples += 1;
        frame = requestAnimationFrame(sample);
      };
      sample();
      state.stop = () => { cancelAnimationFrame(frame); observer.disconnect(); };
    });

    await page.waitForTimeout(25_000);
    expect(calendarRequests, "aucune requête calendrier avant le défilement").toBe(0);
    const sections = page.locator("main.island-home > section");
    await expect(sections).toHaveCount(12);
    for (let index = 1; index < await sections.count(); index += 1) {
      const destination = await sections.nth(index).evaluate(node => node.getBoundingClientRect().top + scrollY);
      await page.evaluate(async target => {
        while (scrollY < Math.min(target, document.documentElement.scrollHeight - innerHeight) - 1) {
          scrollTo({ top: Math.min(target, scrollY + innerHeight / 4), behavior: "instant" });
          await new Promise(resolve => setTimeout(resolve, 120));
        }
      }, destination);
    }
    await expect(page.locator("#contact iframe")).toBeVisible();
    expect(calendarRequests, "une seule requête calendrier après le défilement").toBe(1);
    await page.waitForTimeout(1_700);
    expect((await page.locator("#contact iframe").boundingBox())!.height).toBeCloseTo(620, 0);
    const result = await page.evaluate(() => {
      const { stop, ...result } = window.islandPageStability;
      stop();
      return result;
    });
    await testInfo.attach("stabilite-image-par-image.json", { body: JSON.stringify(result, null, 2), contentType: "application/json" });
    expect(result.samples).toBeGreaterThan(100);
    expect(result.nodesStable, "les mêmes nœuds de section restent montés").toBe(true);
    expect(rangesStayWithin(result.heights, 1), "la hauteur de chaque section reste dans 1 px").toBe(true);
    expect(rangesStayWithin({ document: result.document }, 1), "la hauteur du document reste dans 1 px").toBe(true);
    expect(result.shifts).toBeLessThanOrEqual(.01);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(viewport.width);
  });
}
