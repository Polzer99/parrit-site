import { expectPopulated } from "./content-structure";
import { expect, test } from "./network-deny.setup";
import { PUBLIC_ROUTES } from "./public-routes";

const BASE_URL = process.env.QA_BASE_URL ?? "http://127.0.0.1:3210";
const PROJECT_ACTION = { fr: "Je soumets mon projet", en: "Submit my project" } as const;
const PROJECT_ACTION_SHORT = { fr: "Mon projet", en: "My project" } as const;
test.use({ serviceWorkers: "block" });
test.beforeEach(async ({ page }) => {
  await page.setExtraHTTPHeaders({ "Accept-Language": "en" });
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const pattern of ["https://app.cal.com/**", "https://cal.com/**"]) {
    await page.route(pattern, route => route.fulfill({ contentType: "text/html", body: "" }));
  }
});

for (const path of PUBLIC_ROUTES) {
  const contact = path === "/fr" || path.startsWith("/fr/") ? "/fr#contact" : "/#contact";
  test(`doctrine booking destination and button typography ${path}`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE_URL}${path}`);
    await page.evaluate(() => document.fonts.ready);
    const home = path === "/" || path === "/fr";
    const actions = page.locator('a.rev-button[href*="source=rdv-"], a.rev-button[href*="source=accueil-"]');
    expect(await actions.count()).toBeGreaterThan(0);
    for (const action of await actions.all()) {
      await expectPopulated(action);
      const target = new URL((await action.getAttribute("href"))!, `${BASE_URL}${path}`);
      expect(target.searchParams.get("source")).toMatch(home ? /^(?:rdv-(?:nav|parcours|fin)|accueil-[a-z0-9-]+)$/ : /^rdv-nav$/);
      target.search = "";
      // Repasse de conversion du 21/11/2026 : tous les boutons de rendez-vous mènent au bloc de contact.
      expect(target.href).toBe(`${BASE_URL}${contact}`);
    }
    for (const button of await page.locator(".rev-button:visible").all()) {
      await expect(button).toHaveCSS("font-family", /General Sans/);
      await expect(button).toHaveCSS("font-weight", "600");
      await expect(button).toHaveCSS("text-transform", "none");
      await expect(button).toHaveCSS("letter-spacing", "normal");
      await expect(button).toHaveCSS("border-radius", "99px");
      const inBar = await button.evaluate(node => Boolean(node.closest(".single-header, .island-home > .nav")));
      await expect(button).toHaveCSS("height", inBar ? "48px" : "56px");
      await expect(button).toHaveCSS("font-size", inBar ? "16px" : "18px");
      const appointment = await button.getAttribute("href");
      if (appointment && /(?:rendez-vous|#contact)/.test(appointment) && !/\/rendez-vous(?:\?|#|$)/.test(path)) {
        await expect(button).toHaveText(PROJECT_ACTION[path === "/fr" || path.startsWith("/fr/") ? "fr" : "en"]);
      }
    }
    await page.setViewportSize({ width: 390, height: 844 });
    if (!home) await page.locator(".mobile-menu summary").click();
    const mobile = page.locator(home ? ".island-home .nav .rev-button" : ".single-header .mobile-menu .rev-button");
    await expectPopulated(mobile);
    await expect(mobile).toHaveAttribute("href", contact.replace("#contact", "?source=rdv-nav#contact"));
    await expect(mobile).toHaveCSS("font-family", /General Sans/);
    await expect(mobile).toHaveCSS("text-transform", "none");
    await expect(mobile).toHaveAttribute("aria-label", PROJECT_ACTION[path === "/fr" || path.startsWith("/fr/") ? "fr" : "en"]);
    await expect(mobile).toHaveAttribute("data-short-label", PROJECT_ACTION_SHORT[path === "/fr" || path.startsWith("/fr/") ? "fr" : "en"]);
    expect(await mobile.evaluate(node => getComputedStyle(node, "::before").content.replace(/^['\"]|['\"]$/g, ""))).toBe(PROJECT_ACTION_SHORT[path === "/fr" || path.startsWith("/fr/") ? "fr" : "en"]);
    await expect(mobile).toBeVisible();
  });

  for (const width of [1440, 390]) {
    test(`doctrine one pink accent in every viewport ${path} ${width}`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(`${BASE_URL}${path}`);
      await page.evaluate(() => document.fonts.ready);
      const home = path === "/" || path === "/fr";
      if (home) {
        await expect(page.locator(".island-home .nav .rev-button")).toHaveClass(/\bghost\b/);
        await page.locator(".hero .rev-button").evaluate(node => node.scrollIntoView({ block: "start" }));
        await page.evaluate(() => scrollBy({ top: innerHeight, behavior: "instant" }));
        await expect(page.locator(".island-home .nav .rev-button")).toHaveClass(/\bexec\b/);
        await expect(page.locator(".island-home .fin")).toBeAttached();
        await expect(page.locator(".island-home [data-r=ink] .island-accent-word").first()).toHaveCSS("color", await page.locator(".island-home").evaluate(node => {
          const probe = document.createElement("span");
          probe.style.color = "var(--home-rose)";
          node.append(probe);
          const color = getComputedStyle(probe).color;
          probe.remove();
          return color;
        }));
        return;
      }
      const contentActions = page.locator("main .rev-button.exec");
      const visibleContentActions = await contentActions.evaluateAll(nodes => nodes.filter(node => {
        const bounds = node.getBoundingClientRect();
        return bounds.bottom > 0 && bounds.top < innerHeight && bounds.right > 0 && bounds.left < innerWidth;
      }).length);
      await expect(page.locator(".single-header .rev-button")).toHaveClass(visibleContentActions > 0 ? [/\bghost\b/, /\bghost\b/] : [/\bexec\b/, /\bexec\b/]);
      if (width < 760) await page.locator(".mobile-menu summary").click();
      for (const link of await page.locator("main a:not(.rev-button)").all()) {
        expect(await link.evaluate(el => {
          const probe = document.createElement("span");
          probe.style.color = "var(--brand-core-rose)";
          el.append(probe);
          const pink = getComputedStyle(probe).color;
          probe.remove();
          return getComputedStyle(el).color === pink;
        }), "prose links do not add pink accents").toBe(false);
      }
      // Keep the exact interval comparison from HEAD: sampling scroll positions
      // could miss overlaps. Filled actions now count too, including warm pink.
      const accents = await page.evaluate(() => {
        const probe = document.createElement("span");
        document.body.append(probe);
        const pinks = ["--brand-core-rose", "--brand-accessible-warm", "--accent-on-dark"].map(token => {
          probe.style.color = `var(${token})`;
          return getComputedStyle(probe).color;
        });
        probe.remove();
        const painted = [...document.querySelectorAll("body *")].filter(element => {
          if (!element.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false;
          const bounds = element.getBoundingClientRect();
          if (!bounds.width || !bounds.height) return false;
          const style = getComputedStyle(element);
          return pinks.includes(style.backgroundColor) ||
            (element.matches("a") && pinks.includes(style.color)) ||
            (parseFloat(style.borderTopWidth) > 0 && pinks.includes(style.borderTopColor)) ||
            (getComputedStyle(element, "::before").content !== "none" &&
              parseFloat(getComputedStyle(element, "::before").borderTopWidth) > 0 &&
              pinks.includes(getComputedStyle(element, "::before").borderTopColor));
        });
        // Descendants painted as part of the same action are one accent.
        return painted.filter(element => !painted.some(other => other !== element && other.contains(element))).map(element => {
          const bounds = element.getBoundingClientRect();
          return { label: `${element.tagName}.${element.className}`, top: bounds.top + scrollY, bottom: bounds.bottom + scrollY };
        });
      });
      await testInfo.attach("pink-accents", { body: JSON.stringify(accents, null, 2), contentType: "application/json" });
      for (let i = 0; i < accents.length; i++) {
        for (const other of accents.slice(i + 1)) {
          const gap = Math.max(accents[i].top, other.top) - Math.min(accents[i].bottom, other.bottom);
          expect(gap, `${accents[i].label} and ${other.label} share a viewport`).toBeGreaterThanOrEqual(844);
        }
      }
      if (width < 760) {
        await page.keyboard.press("Escape");
        await expect(page.locator(".mobile-menu nav")).not.toBeVisible();
      }
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      const bottomActionVisible = await page.locator("main .rev-button.exec").evaluateAll(nodes => nodes.some(node => {
        const bounds = node.getBoundingClientRect();
        return bounds.bottom > 0 && bounds.top < innerHeight && bounds.right > 0 && bounds.left < innerWidth;
      }));
      await expect(page.locator(".single-header .rev-button")).toHaveClass(bottomActionVisible ? [/\bghost\b/, /\bghost\b/] : [/\bexec\b/, /\bexec\b/]);
    });
  }
}

for (const locale of ["fr", "en"] as const) {
  const home = locale === "fr" ? "/fr" : "/";
  test(`doctrine header accent without JavaScript ${locale}`, async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, serviceWorkers: "block", extraHTTPHeaders: { "Accept-Language": "en" } });
    const blocked: string[] = [];
    await context.route("**/*", async route => {
      if (["localhost", "127.0.0.1"].includes(new URL(route.request().url()).hostname)) return route.continue();
      blocked.push(route.request().url());
      await route.abort("blockedbyclient");
    });
    try {
      const page = await context.newPage();
      for (const path of PUBLIC_ROUTES.filter(path => locale === "fr" ? path.startsWith("/fr") : !path.startsWith("/fr"))) {
        await page.goto(`${BASE_URL}${path}`);
        const homePage = path === "/" || path === "/fr";
        if (homePage) await expect(page.locator(".island-home .nav .rev-button")).toHaveClass(/\bghost\b/);
        else await expect(page.locator(".single-header .rev-button")).toHaveClass([/\bghost\b/, /\bghost\b/]);
      }
    } finally {
      await context.close();
      expect(blocked, "No external requests without JavaScript").toEqual([]);
    }
  });

  for (const width of [1440, 768, 375, 390]) {
    test(`doctrine island home composition ${locale} ${width}`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(`${BASE_URL}${home}`);
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator("main.island-home > section")).toHaveCount(12);
      expect(await page.locator("main").innerText()).not.toMatch(/FormIA|Content Factor|usines? de contenu/i);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      await expect(page.locator(".cal-instrument")).toHaveCSS("box-shadow", "none");
      await expect(page.locator(".quick-capture, .contact-fallback")).toHaveCount(0);
      await testInfo.attach(`doctrine-${locale}-${width}`, { body: await page.screenshot({ fullPage: true, animations: "disabled" }), contentType: "image/png" });
    });
  }
}
