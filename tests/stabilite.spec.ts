import { readFile } from "node:fs/promises";
import { CAL_LINK_COMMISSION, CAL_LINK_COMMISSION_EN } from "../site.config";
import { test, expect } from "./network-deny.setup";

const BASE = process.env.QA_BASE_URL ?? "http://127.0.0.1:3210";
const VIEWPORTS = [
  { width: 1440, height: 800 },
  { width: 1280, height: 720 },
  { width: 800, height: 1100 },
  { width: 390, height: 844 },
] as const;
const local = (locale: "fr" | "en") => new URL(locale === "fr" ? "/fr" : "/", BASE).href;

test.use({ serviceWorkers: "block" });

for (const locale of ["fr", "en"] as const) for (const viewport of VIEWPORTS) {
  test(`General Sans est la fonte initiale du titre ${locale} ${viewport.width}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto(local(locale), { waitUntil: "domcontentloaded" });
    const title = page.locator(".island-home .hero h1");
    await expect(title).toBeVisible();
    expect(await title.evaluate(node => getComputedStyle(node).fontFamily.split(",")[0].replace(/[\"']/g, "").trim())).toBe("General Sans");
  });

  test(`le titre reste à 1 px et CLS 0,01 pendant le chargement des fontes ${locale} ${viewport.width}`, async ({ page }) => {
    await page.setViewportSize(viewport);
    let releaseFonts = () => {};
    const fontGate = new Promise<void>(resolve => { releaseFonts = resolve; });
    await page.route(/^http:\/\/127\.0\.0\.1:3210\/fonts\/rev02\/GeneralSans-(?:Regular|Medium|Semibold)\.woff2$/, async route => {
      const url = new URL(route.request().url());
      const body = await readFile(`public${url.pathname}`);
      await fontGate;
      await route.fulfill({ contentType: "font/woff2", body });
    });
    await page.addInitScript(() => {
      (window as Window & { __fontCls?: number }).__fontCls = 0;
      new PerformanceObserver(list => {
        for (const entry of list.getEntries()) {
          const shift = entry as PerformanceEntry & { hadRecentInput: boolean; value: number };
          if (!shift.hadRecentInput) (window as Window & { __fontCls?: number }).__fontCls! += shift.value;
        }
      }).observe({ type: "layout-shift", buffered: true });
    });
    try {
      await page.goto(local(locale), { waitUntil: "domcontentloaded" });
      const title = page.locator(".island-home .hero h1");
      await expect(title).toBeVisible();
      const before = await title.boundingBox();
      expect(before).not.toBeNull();
      releaseFonts();
      await page.evaluate(() => document.fonts.ready);
      const after = await title.boundingBox();
      expect(after).not.toBeNull();
      expect(Math.abs(after!.y - before!.y)).toBeLessThanOrEqual(1);
      expect(Math.abs(after!.height - before!.height)).toBeLessThanOrEqual(1);
      expect(await page.evaluate(() => (window as Window & { __fontCls?: number }).__fontCls ?? 0)).toBeLessThanOrEqual(.01);
    } finally {
      releaseFonts();
    }
  });

  test(`géométrie stable et redimensionnement Cal après 1500 ms ${locale} ${viewport.width}`, async ({ page }) => {
    const link = locale === "fr" ? CAL_LINK_COMMISSION : CAL_LINK_COMMISSION_EN;
    const sdk = await readFile("node_modules/@calcom/embed-core/dist/embed/embed.js", "utf8");
    await page.route("https://app.cal.com/embed/embed.js", route => route.fulfill({ contentType: "application/javascript", body: sdk }));
    await page.route(new RegExp(`^https://app\\.cal\\.com/${link}/embed\\?.*$`), route => {
      const url = new URL(route.request().url());
      expect(url.hostname).toBe("app.cal.com");
      expect(url.pathname).toBe(`/${link}/embed`);
      return route.fulfill({
        contentType: "text/html",
        body: `<!doctype html><html><body style="margin:0"><main style="height:620px">Calendrier local</main><script>
        const send=(type,data={})=>parent.postMessage({fullType:"CAL:commission:"+type,data},"*");
        send("__iframeReady");setTimeout(()=>{send("__dimensionChanged",{iframeHeight:620});send("linkReady")},1500);
      </script></body></html>`,
      });
    });
    await page.setViewportSize(viewport);
    await page.addInitScript(() => {
      (window as Window & { __stableCls?: number }).__stableCls = 0;
      new PerformanceObserver(list => {
        for (const entry of list.getEntries()) {
          const shift = entry as PerformanceEntry & { hadRecentInput: boolean; value: number };
          if (!shift.hadRecentInput) (window as Window & { __stableCls?: number }).__stableCls! += shift.value;
        }
      }).observe({ type: "layout-shift", buffered: true });
    });
    await page.goto(local(locale));
    await page.evaluate(() => document.fonts.ready);
    const widths = await page.locator("main.island-home > section").evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().width));
    expect(widths.every(width => Math.abs(width - viewport.width) <= 1)).toBe(true);
    await page.locator("#contact").scrollIntoViewIfNeeded();
    await expect(page.locator("#contact iframe")).toBeVisible();
    await page.waitForTimeout(1700);
    expect((await page.locator("#contact iframe").boundingBox())!.height).toBeCloseTo(620, 0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(viewport.width);
    expect(await page.evaluate(() => (window as Window & { __stableCls?: number }).__stableCls ?? 0)).toBeLessThanOrEqual(.01);
  });
}
