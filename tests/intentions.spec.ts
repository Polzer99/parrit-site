import { hasFrenchJournalTranslation } from "../src/system/journal-translations";
import { test, expect } from "./network-deny.setup";

const BASE = process.env.QA_BASE_URL ?? "http://127.0.0.1:3210";
const local = (path: string) => {
  const url = new URL(path, BASE);
  expect(["localhost", "127.0.0.1"]).toContain(url.hostname);
  return url.href;
};

// Les intentions de l’ancien accueil sont retirées : les quatre actions, leurs
// sources et leurs utm_* sont désormais contrôlées dans accueil-ile.spec.ts.
// Les contrats Journal et navigation hors accueil restent ici inchangés.
for (const locale of ["fr", "en"] as const) {
  for (const width of [1440, 1100, 1099, 390]) test(`Journal reading time, themes and column breakpoint ${locale} ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(local(`${locale === "fr" ? "/fr" : ""}/journal`));
    const cards = page.locator(".journal-index > li");
    expect(await cards.count()).toBeGreaterThan(0);
    for (const card of await cards.all()) {
      await expect(card.locator("a")).toHaveCount(1);
      const href = await card.locator("a").getAttribute("href");
      const slug = href!.split("/").at(-1)!;
      const translated = locale === "fr" && hasFrenchJournalTranslation(slug);
      await expect(card.locator("a")).toHaveAttribute("href", `${translated ? "/fr" : ""}/journal/${slug}`);
      await expect(card.locator("a")).toHaveAttribute("hreflang", translated ? "fr" : "en");
      await expect(card.locator(".journal-reading-time")).toHaveText(locale === "fr" ? /^[1-9]\d* min de lecture$/ : /^[1-9]\d* min read$/);
    }
    await expect(page.locator(`a[href="${locale === "fr" ? "/fr" : ""}/journal/one-card-one-action"] .journal-entry-theme`)).toHaveCount(0);
    await expect(page.locator(`a[href="${locale === "fr" ? "/fr" : ""}/journal/the-claim-a-green-pipeline-never-makes"] .journal-entry-theme`)).toHaveCount(2);
    const columns = await page.locator(".journal-index").evaluate(element => getComputedStyle(element).gridTemplateColumns.split(" ").length);
    expect(columns).toBe(width >= 1100 ? 2 : 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}

for (const locale of ["fr", "en"] as const) for (const javaScriptEnabled of [true, false]) {
  test.describe(`off-home appointment ${locale} JS=${javaScriptEnabled}`, () => {
    test.use({ javaScriptEnabled });
    for (const width of [1440, 390]) test(`same label and destination at ${width}`, async ({ page }) => {
      await page.route("https://app.cal.com/embed/embed.js", route => route.fulfill({ contentType: "application/javascript", body: "" }));
      await page.setViewportSize({ width, height: 844 });
      await page.setExtraHTTPHeaders({ "Accept-Language": "en" });
      const prefix = locale === "fr" ? "/fr" : "";
      for (const route of ["/journal", "/journal/themes/ai-sprints", "/legal", "/journal/what-is-parrit-ai"]) {
        await page.goto(local(`${prefix}${route}?utm_campaign=navigation&source=old`));
        if (width <= 900) await page.locator(".mobile-menu summary").click();
        const action = page.locator(".single-header a.rev-button:visible");
        await expect(action).toHaveCount(1);
        await expect(action).toHaveText(locale === "fr" ? "Je soumets mon projet" : "Submit my project");
        const target = new URL((await action.getAttribute("href"))!, BASE);
        expect(target.pathname).toBe(prefix || "/");
        expect(target.hash).toBe("#contact");
        expect(target.searchParams.getAll("source")).toEqual(["rdv-nav"]);
        expect(target.searchParams.get("utm_campaign")).toBe(javaScriptEnabled ? "navigation" : null);
        await action.click();
        await expect(page).toHaveURL(target.href);
        await expect(page.locator("#contact h2")).toBeInViewport();
      }
    });
  });
}
