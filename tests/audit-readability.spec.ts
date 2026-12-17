import { PUBLIC_ROUTES } from "./public-routes";
import { MOBILE_MENU_TOGGLE_SELECTOR } from "./interactive-controls";
import { expect, test } from "./network-deny.setup";

async function tokenColor(element: import("@playwright/test").Locator, token: string) {
  return element.evaluate((el, name) => {
    const probe = document.createElement("span");
    probe.style.color = `var(${name})`;
    el.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  }, token);
}

const BASE_URL = process.env.QA_BASE_URL ?? "http://127.0.0.1:3210";
test.use({ serviceWorkers: "block" });
test.beforeEach(async ({ page }) => {
  await page.setExtraHTTPHeaders({ "Accept-Language": "en" });
  for (const pattern of ["https://app.cal.com/**", "https://cal.com/**"]) {
    await page.route(pattern, route => route.fulfill({ contentType: "text/html", body: "" }));
  }
});

for (const width of [375, 390, 1440]) {
  for (const path of PUBLIC_ROUTES) {
    test(`audit readability ${path} at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(`${BASE_URL}${path}`);
      await page.evaluate(() => document.fonts.ready);
      const home = path === "/" || path === "/fr";

      if (width < 760 && !home) {
        const menuToggle = page.locator(MOBILE_MENU_TOGGLE_SELECTOR);
        await expect(menuToggle).toBeVisible();
        await expect(menuToggle).toHaveText(/\S/);
        await menuToggle.click();
        const mobileAction = page.locator(".single-header .mobile-menu .rev-button");
        await expect(mobileAction).toBeVisible();
        await expect(mobileAction).toHaveCSS("padding", "14px 24px");
        await expect(mobileAction).toHaveCSS("font-size", "16px");
        expect((await mobileAction.boundingBox())!.height).toBeGreaterThanOrEqual(48);
        await page.keyboard.press("Escape");
        await expect(page.locator(".mobile-menu")).not.toHaveAttribute("open", "");
      }
      if (width < 760 && home) {
        const mobileAction = page.locator(".island-home .nav .rev-button");
        await expect(mobileAction).toBeVisible();
        // Accueil île, section 19.5 : le bouton de navigation est passé de 15 à 16 px pour rester lisible.
        await expect(mobileAction).toHaveCSS("font-size", "16px");
        expect((await mobileAction.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      }
      if (width >= 760 && !home) {
        const header = page.locator(".single-header > .wrap > .rev-button");
        await expect(header).toHaveCSS("color", await tokenColor(header, "--white"));
        await expect(header).toHaveCSS("border-top-color", await tokenColor(header, "--white"));
        await expect(header).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
      }
      if (home) await expect(page.locator("#contact .cal-embed-stage")).toBeVisible();
      const result = await page.evaluate(({ menuToggleSelector, islandHome }) => {
        const visible = (el: Element) => el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().height > 0;
        const actions = [...document.querySelectorAll(`.rev-button, ${menuToggleSelector}, .fp-cta, .locale-toggle button`)].filter(visible);
        const targets = [...document.querySelectorAll(islandHome ? ".island-home .nav a:not(.btn), .island-home .fin footer a" : ".desktop-nav a, .mobile-menu a, .single-footer a, .languages a")].filter(visible);
        const h3 = [...document.querySelectorAll("main h3")].filter(visible);
        const prose = [...document.querySelectorAll("main p, main li, main dd, .goal-results [data-result]:not([hidden])")].filter(el => visible(el) && !el.closest(".sr-only"));
        return {
          actions: actions.map(el => ({ navigation: el.matches(".island-home .nav .btn"), homeExpectedSize: el.matches(".island-home .nav .btn") ? 16 : el.matches(".island-home .hero .btn") ? 19 : el.matches(".island-home .fin .btn") ? 22 : el.matches(".island-home .btn") ? 17 : null, prominent: el.matches(".single-page :is(.hero,.final-call,.founder) .btn.exec, .journal-theme-hero .rev-button.exec"), text: el.textContent, height: el.getBoundingClientRect().height, size: parseFloat(getComputedStyle(el).fontSize), weight: getComputedStyle(el).fontWeight })),
          targets: targets.map(el => ({ text: el.textContent, height: el.getBoundingClientRect().height })),
          h1: parseFloat(getComputedStyle(document.querySelector("h1")!).fontSize),
          h3: [...new Set(h3.map(el => getComputedStyle(el).fontSize))],
          smallProse: prose.filter(el => parseFloat(getComputedStyle(el).fontSize) < (el.matches("[data-result]") ? 18 : 16)).map(el => el.textContent),
          tightProse: prose.filter(el => {
            const style = getComputedStyle(el);
            const size = parseFloat(style.fontSize);
            return size < 24 && parseFloat(style.lineHeight) / size < 1.45;
          }).map(el => el.textContent),
          overflow: document.documentElement.scrollWidth > innerWidth,
        };
      }, { menuToggleSelector: MOBILE_MENU_TOGGLE_SELECTOR, islandHome: home });
      expect(result.actions.length).toBeGreaterThan(0);
      for (const action of result.actions) {
        expect(action.height, action.text ?? "action").toBeGreaterThanOrEqual(home && action.navigation ? 44 : 48);
        // Correctif 2, 08/11 : hero/banner use the founder’s existing large type.
        // 21/11/2026 (soir, décision 10) : le héros des pages d'offre porte aussi le grand bouton ; mêmes seuils.
        if (!home) expect(action.size).toBe(action.prominent ? 22 : 16);
        else expect(action.size).toBe(action.homeExpectedSize);
        expect(action.weight).toBe("600");
      }
      for (const target of result.targets) expect(target.height, target.text ?? "target").toBeGreaterThanOrEqual(44);
      expect(result.h1).toBeGreaterThanOrEqual(32);
      if (!home) expect(result.h3.every(size => size === "22px")).toBe(true);
      else expect(result.h3.length).toBeGreaterThan(0);
      expect(result.smallProse).toEqual([]);
      expect(result.tightProse).toEqual([]);
      expect(result.overflow).toBe(false);
      if (home) {
        await expect(page.locator("main.island-home > section")).toHaveCount(12);
        await expect(page.locator("main.island-home a.rev-button")).toHaveCount(4);
        await expect(page.locator("#contact .cal-instrument")).toHaveCount(1);
        await expect(page.locator(".goal-results, .founder, .contact-fallback")).toHaveCount(0);
      }
    });
  }
}
