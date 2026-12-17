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
        await expect(mobileAction).toHaveCSS("padding", "0px 20px");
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
        expect((await mobileAction.boundingBox())!.height).toBeGreaterThanOrEqual(48);
      }
      if (width >= 760 && !home) {
        const header = page.locator(".single-header > .wrap > .rev-button");
        const contentActionVisible = await page.locator("main .rev-button.exec").evaluateAll(nodes => nodes.some(node => {
          const bounds = node.getBoundingClientRect();
          return bounds.bottom > 0 && bounds.top < innerHeight && bounds.right > 0 && bounds.left < innerWidth;
        }));
        if (contentActionVisible) {
          await expect(header).toHaveCSS("color", await tokenColor(header, "--white"));
          await expect(header).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
        } else {
          await expect(header).toHaveCSS("color", await tokenColor(header, "--brand-accessible-ink"));
          await expect(header).toHaveCSS("background-color", await tokenColor(header, "--brand-core-rose"));
        }
      }
      if (home) await expect(page.locator("#contact .cal-embed-stage")).toBeVisible();
      const result = await page.evaluate(({ menuToggleSelector, islandHome }) => {
        const visible = (el: Element) => el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && el.getBoundingClientRect().width > 0 && el.getBoundingClientRect().height > 0;
        const actions = [...document.querySelectorAll(`.rev-button, ${menuToggleSelector}, .fp-cta, .locale-toggle button`)].filter(visible);
        const targets = [...document.querySelectorAll(islandHome ? ".island-home .nav a:not(.btn), .island-home .fin footer a" : ".desktop-nav a, .mobile-menu a, .single-footer a, .languages a")].filter(visible);
        const h3 = [...document.querySelectorAll("main h3")].filter(visible);
        const prose = [...document.querySelectorAll("main p, main li, main dd, .goal-results [data-result]:not([hidden])")].filter(el => visible(el) && !el.closest(".sr-only"));
        return {
          actions: actions.map(el => ({ navigation: Boolean(el.closest(".single-header, .island-home > .nav")), text: el.textContent, height: el.getBoundingClientRect().height, size: parseFloat(getComputedStyle(el).fontSize), weight: getComputedStyle(el).fontWeight })),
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
        expect(action.height, action.text ?? "action").toBeGreaterThanOrEqual(action.navigation ? 48 : 56);
        expect(action.size).toBe(action.navigation ? 16 : 18);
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
