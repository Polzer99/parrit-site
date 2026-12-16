import { readFile } from "node:fs/promises";
import { CAL_LINK_COMMISSION, CAL_LINK_COMMISSION_EN } from "../site.config";
import { HOME_ISLAND_TEXTS } from "../src/system/home-island-texts.generated";
import { test, expect } from "./network-deny.setup";

const BASE = process.env.QA_BASE_URL ?? "http://127.0.0.1:3210";
const local = (path: string) => new URL(path, BASE).href;
const ANCHORS = ["references", "partenaires", "team", "terrain", "offres", "offers", "services", "technologies", "en-production", "in-production", "ce-qui-change", "what-changes", "parcours", "path", "mesures", "contact", "reservation", "questions"];
const SECTION_ORDER = ["hero", "man", "clients", "etages", "cib", "dit", "chemin", "eq", "presse", "contact", "questions", "fin"];

test.use({ serviceWorkers: "block" });

test.beforeEach(async ({ page }) => {
  const sdk = await readFile("node_modules/@calcom/embed-core/dist/embed/embed.js", "utf8");
  await page.route("**/embed/embed.js", route => route.fulfill({ contentType: "application/javascript", body: sdk }));
  await page.route("**/embed?**", route => route.fulfill({
    contentType: "text/html",
    body: `<!doctype html><html><head><style>html,body{margin:0}main{height:1200px;background:#fff}</style></head>
      <body><main>Calendrier local</main><script>
        const send=(type,data={})=>parent.postMessage({fullType:"CAL:commission:"+type,data},"*");
        send("__iframeReady");send("__dimensionChanged",{iframeHeight:1200});send("linkReady");
      </script></body></html>`,
  }));
});

for (const locale of ["fr", "en"] as const) {
  const home = locale === "fr" ? "/fr" : "/";
  const copy = HOME_ISLAND_TEXTS[locale];

  test(`composition, texte, preuves et attribution de l’île (${locale})`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 800 });
    await page.goto(local(`${home}?utm_campaign=qa&utm_custom=kept`));
    await expect(page.locator("main.island-home > section")).toHaveCount(12);
    expect(await page.locator("main.island-home > section").evaluateAll(nodes => nodes.map(node => node.id || node.classList[0]))).toEqual(SECTION_ORDER);
    await expect(page.locator("body > .single-header")).toBeHidden();
    await expect(page.locator("body > .single-footer")).toBeHidden();
    await expect(page.locator("main.island-home > .nav")).toHaveCount(1);
    await expect(page.locator("#ile path[d]")).toHaveCount(227);
    await expect(page.locator("#ile .z[role=button]")).toHaveCount(16);
    await expect(page.locator(".ring article")).toHaveCount(40);
    await expect(page.locator("#noms li")).toHaveCount(5);
    await expect(page.locator("#etages li")).toHaveCount(3);
    await expect(page.locator("#etages .screen-line")).toHaveCount(9);
    await expect(page.locator(".qa details")).toHaveCount(8);
    await expect(page.locator(".qa details").first()).toHaveAttribute("open", "");
    for (const id of ANCHORS) await expect(page.locator(`#${id}`), id).toHaveCount(1);

    await expect(page.locator("h1")).toHaveText(copy.H1.join(" ").replaceAll("*", ""));
    await expect(page.locator(".hero > .mot > p")).toHaveText(copy.LIGNE[0].replaceAll("*", ""));
    for (const text of [copy.JEVEUX[0], copy.CLIENTS[0], copy.ETAGES[0], copy.CHEMIN[0].replaceAll("*", ""), copy.PRESSE[0], copy.RDV[0].replaceAll("*", ""), copy.QUESTIONS[0]]) {
      await expect(page.getByText(text, { exact: true }).first()).toBeAttached();
    }
    const structuredData = page.locator("script[type='application/ld+json']");
    await expect(structuredData).toHaveCount(3);
    const faqGraphs = await structuredData.evaluateAll(nodes => nodes
      .map(node => JSON.parse(node.textContent ?? "{}") as { "@type"?: string; mainEntity?: unknown[] })
      .filter(graph => graph["@type"] === "FAQPage"));
    expect(faqGraphs).toHaveLength(1);
    expect(faqGraphs[0]?.mainEntity).toHaveLength(8);
    await expect(page.locator("#contact")).not.toContainText(/Paul Larmaraud|9 h 30|11 h 00|€|\beuros?\b/i);
    await expect(page.locator("img[src*='/photos/session/']")).toHaveCount(0);
    await expect(page).not.toHaveTitle(/Tourcoing|Paris/);

    const actions = page.locator("main.island-home a.rev-button");
    await expect(actions).toHaveCount(4);
    const expectedSources = ["rdv-nav", "accueil-hero", "rdv-parcours", "rdv-fin"];
    expect(await actions.evaluateAll(nodes => nodes.map(node => {
      const url = new URL((node as HTMLAnchorElement).href);
      return {
        label: node.textContent?.trim(),
        source: url.searchParams.get("source"),
        campaign: url.searchParams.get("utm_campaign"),
        custom: url.searchParams.get("utm_custom"),
        hash: url.hash,
      };
    }))).toEqual(expectedSources.map((source, index) => ({
      label: index === 0 ? copy.MENU[4] : copy.BOUTON[0],
      source, campaign: "qa", custom: "kept", hash: "#contact",
    })));
  });

  test(`registres, scènes fixes et retouches visuelles (${locale})`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 800 });
    await page.goto(local(home));
    const root = page.locator("main.island-home");
    expect(await root.evaluate(node => getComputedStyle(node).overflowY)).not.toMatch(/hidden|clip/);

    for (const [selector, register, token] of [[".man", "sky", "--home-sky"], [".dit", "ink", "--home-ink"], ["#chemin", "ink", "--home-ink"], [".pr", "sky", "--home-sky"]] as const) {
      await page.locator(selector).scrollIntoViewIfNeeded();
      await expect(root).toHaveAttribute("data-r", register);
      await expect.poll(() => root.evaluate((node, variable) => {
        const style = getComputedStyle(node);
        const probe = document.createElement("span");
        probe.style.background = `var(${variable})`;
        node.append(probe);
        const expected = getComputedStyle(probe).backgroundColor;
        probe.remove();
        return style.backgroundColor === expected;
      }, token)).toBe(true);
    }

    for (const selector of ["#clients", "#etages"]) {
      const section = page.locator(selector);
      const position = await section.locator(":scope > div").evaluate(node => getComputedStyle(node).position);
      expect(position).toBe("sticky");
      await section.evaluate(node => scrollTo({ top: node.getBoundingClientRect().top + scrollY + node.getBoundingClientRect().height / 2, behavior: "instant" }));
      const box = await section.locator(":scope > div").boundingBox();
      expect(box).not.toBeNull();
      expect(box!.y).toBeCloseTo(0, 0);
      expect(box!.height).toBeGreaterThan(0);
    }

    await page.locator("#pas button").nth(1).click();
    const readPlaceLabels = () => page.locator("#ile [data-z] .nom").evaluateAll(nodes => nodes.map(node => {
      const rect = node.querySelector("rect");
      const text = node.querySelector("text");
      return { label: text?.textContent?.trim(), fill: rect ? getComputedStyle(rect).fill : "", opacity: rect ? getComputedStyle(rect).fillOpacity : "", textFill: text ? getComputedStyle(text).fill : "", active: Boolean(node.closest(".vif")) };
    }));
    await expect.poll(async () => {
      const labels = await readPlaceLabels();
      return labels.find(label => label.active)?.fill !== labels.find(label => !label.active)?.fill;
    }).toBe(true);
    const labels = await readPlaceLabels();
    expect(labels).toHaveLength(6);
    expect(labels.every(label => label.label && label.opacity === "1" && label.textFill !== "none")).toBe(true);
    expect(new Set(labels.filter(label => !label.active).map(label => label.fill)).size).toBe(1);
    expect(new Set(labels.filter(label => label.active).map(label => label.fill)).size).toBe(1);
    expect(labels.find(label => label.active)?.fill).not.toBe(labels.find(label => !label.active)?.fill);

    for (const logo of await page.locator("#clients .logo > span").all()) {
      await expect(logo).toHaveCSS("background-color", "rgb(255, 255, 255)");
      await expect(logo.locator("img")).toHaveCount(1);
    }
    expect(await page.locator(".ring article h3").first().evaluate(node => getComputedStyle(node, "::first-letter").textTransform)).toBe("uppercase");
    await expect(page.locator("#etages .screen-line")).toHaveCount(9);

    const calendarStage = page.locator("#contact .cal-embed-stage");
    await calendarStage.scrollIntoViewIfNeeded();
    const frame = page.locator("#contact .cal-embed-stage iframe");
    await expect(frame).toBeVisible();
    const frameUrl = new URL(await frame.getAttribute("src") ?? "", BASE);
    expect(frameUrl.pathname).toBe(`/${locale === "fr" ? CAL_LINK_COMMISSION : CAL_LINK_COMMISSION_EN}/embed`);
    expect(frameUrl.searchParams.get("theme")).toBe("light");
    await expect(calendarStage).toHaveCSS("background-color", "rgb(255, 255, 255)");
    const calendar = page.locator("#contact .cal-inline-container");
    await expect(calendar).toHaveCount(1);
    await expect(calendar).toHaveCSS("overflow-y", "auto");
    expect((await calendar.boundingBox())!.height).toBeLessThanOrEqual(720);
    expect(await calendar.evaluate(node => node.scrollHeight > node.clientHeight)).toBe(true);
    expect(await calendar.evaluate(node => {
      node.scrollTop = node.scrollHeight;
      return node.scrollTop + node.clientHeight >= node.scrollHeight - 1;
    })).toBe(true);
  });

  for (const width of [1440, 390]) test(`îlots à la souris et au clavier à ${width}px (${locale})`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(local(home));
    const firstPlace = page.locator("#ile [data-z='1']");
    await firstPlace.hover();
    await expect(firstPlace).toHaveClass(/vif/);
    await expect(page.locator("#ln")).toContainText(copy.ILE1[0]);
    await page.mouse.move(0, 0);
    await firstPlace.focus();
    await expect(firstPlace).toHaveClass(/vif/);
    await page.keyboard.press("Enter");
    await expect(page.locator("#ln")).toContainText(copy.ILE1[0]);

    await page.mouse.move(0, 0);
    await page.locator(".nav .wm").focus();
    const islets = page.locator("#ile [data-ilot]");
    await expect(islets).toHaveCount(9);
    const pale = await page.locator("main.island-home").evaluate(root => {
      const probe = document.createElement("span");
      probe.style.color = "var(--home-pale)";
      root.append(probe);
      const value = getComputedStyle(probe).color;
      probe.remove();
      return value;
    });
    expect(pale).toBe("rgb(213, 234, 239)");
    for (const islet of await islets.all()) {
      const label = islet.locator(":scope > .nom");
      await expect(label.locator("text")).toHaveCSS("fill", pale);
      await expect(label.locator("rect")).toHaveCSS("fill-opacity", "0");
      const land = await islet.locator(".terre").first().boundingBox();
      expect(land).not.toBeNull();
      await page.mouse.move(land!.x + land!.width / 2, land!.y + land!.height / 2);
      await expect(islet).toHaveClass(/vif/);
      await expect(label.locator("rect")).toHaveCSS("fill-opacity", "1");
      await expect.poll(() => islet.locator(":scope > .lev").evaluate(node => getComputedStyle(node).transform)).not.toMatch(/^(none|matrix\(1, 0, 0, 1, 0, 0\))$/);
    }
    await page.mouse.move(0, 0);
  });

  for (const width of [390, 768, 1024, 1440, 1920]) {
    test(`carte entière, bouton intrinsèque et aucun débordement à ${width}px (${locale})`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(local(home));
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      const hero = await page.locator(".hero").boundingBox();
      const island = await page.locator("#ile").boundingBox();
      expect(hero).not.toBeNull();
      expect(island).not.toBeNull();
      expect(island!.x).toBeGreaterThanOrEqual(hero!.x - 1);
      expect(island!.x + island!.width).toBeLessThanOrEqual(hero!.x + hero!.width + 1);
      const heroAction = (await page.locator(".hero .btn").boundingBox())!;
      expect(heroAction.width).toBeLessThan(width);
      await expect(page.locator(".hero .btn svg[data-connector='VS-CONNECTOR']")).toHaveCount(1);
      expect((await page.locator(".hero .btn svg[data-connector='VS-CONNECTOR']").boundingBox())!.width).toBeLessThanOrEqual(15);
      if (width <= 820) {
        await expect(page.locator(".nav .languages")).toBeHidden();
        await expect(page.locator(".fin .languages")).toBeVisible();
        expect(heroAction.width).toBeLessThan((await page.locator(".hero .mot").boundingBox())!.width);
        for (const action of await page.locator("main.island-home a.rev-button").all()) expect((await action.boundingBox())!.width).toBeLessThan(width);
      }
      if (width === 390) {
        const logo = (await page.locator(".nav .wm").boundingBox())!;
        const navigationAction = (await page.locator(".nav .btn").boundingBox())!;
        expect(logo.x + logo.width).toBeLessThanOrEqual(navigationAction.x);
      }
      expect(await page.locator(".word").evaluateAll(nodes => nodes.every(node => (node.textContent ?? "").trim().length > 0))).toBe(true);
      expect(await page.locator(".bob").evaluateAll(nodes => nodes.every(node => getComputedStyle(node).animationName === "none"))).toBe(true);
    });
  }

  for (const auditWidth of [390, 1440]) test(`CLS et contraste restent sous les seuils du dépôt à ${auditWidth}px (${locale})`, async ({ page }) => {
    await page.setViewportSize({ width: auditWidth, height: 800 });
    await page.addInitScript(() => {
      const state = window as Window & { __islandCls?: number };
      state.__islandCls = 0;
      new PerformanceObserver(list => {
        for (const entry of list.getEntries()) {
          const shift = entry as PerformanceEntry & { hadRecentInput: boolean; value: number };
          if (!shift.hadRecentInput) state.__islandCls = (state.__islandCls ?? 0) + shift.value;
        }
      }).observe({ type: "layout-shift", buffered: true });
    });
    await page.goto(local(home));
    await page.evaluate(() => document.fonts.ready);
    const root = page.locator("main.island-home");
    const failures = new Set<string>();
    for (const section of await page.locator("main.island-home > section").all()) {
      const register = await section.getAttribute("data-r");
      if (!register) throw new Error("Island section without data-r");
      await section.evaluate(node => {
        const bounds = node.getBoundingClientRect();
        const target = bounds.height < innerHeight * .5
          ? scrollY + bounds.top - innerHeight * .5 + 1
          : scrollY + bounds.top + Math.min(bounds.height / 2, innerHeight * .6);
        scrollTo({ top: target, behavior: "instant" });
      });
      await expect(root).toHaveAttribute("data-r", register);
      await expect.poll(() => root.evaluate((node, activeRegister) => {
        const probe = document.createElement("span");
        probe.style.background = `var(--home-${activeRegister})`;
        node.append(probe);
        const expected = getComputedStyle(probe).backgroundColor;
        probe.remove();
        return getComputedStyle(node).backgroundColor === expected;
      }, register)).toBe(true);
      await expect.poll(() => page.evaluate(() => document.getAnimations().filter(animation => {
        const endTime = animation.effect?.getComputedTiming().endTime;
        return typeof endTime === "number" && Number.isFinite(endTime) && animation.playState !== "finished" && animation.playState !== "idle";
      }).length)).toBe(0);
      const sectionFailures = await root.evaluate(node => {
        type Color = [number, number, number, number];
        const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
        if (!context) throw new Error("Missing canvas parser");
        const parse = (value: string): Color => {
          context.clearRect(0, 0, 1, 1);
          context.fillStyle = value;
          context.fillRect(0, 0, 1, 1);
          return [...context.getImageData(0, 0, 1, 1).data].map(channel => channel / 255) as Color;
        };
        const over = (front: Color, back: Color): Color => {
          const alpha = front[3] + back[3] * (1 - front[3]);
          if (!alpha) return [0, 0, 0, 0];
          return [0, 1, 2].map(index => (front[index] * front[3] + back[index] * back[3] * (1 - front[3])) / alpha).concat(alpha) as Color;
        };
        const paint = (element: Element, foreground: Color = [0, 0, 0, 0]): Color => {
          let result = foreground;
          for (let ancestor: Element | null = element; ancestor; ancestor = ancestor.parentElement) {
            const style = getComputedStyle(ancestor);
            result = over(result, parse(style.backgroundColor));
            result[3] *= Number(style.opacity);
          }
          return over(result, [1, 1, 1, 1]);
        };
        const luminance = (color: Color) => {
          const [red, green, blue] = color.slice(0, 3).map(channel => channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4);
          return .2126 * red + .7152 * green + .0722 * blue;
        };
        const ratio = (front: Color, back: Color) => {
          const [high, low] = [luminance(front), luminance(back)].sort((a, b) => b - a);
          return (high + .05) / (low + .05);
        };
        const result: string[] = [];
        const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
          const element = walker.currentNode.parentElement;
          if (!element || !walker.currentNode.textContent?.trim() || element.closest("svg,script,style,.island-server-copy") || element.matches(".wm > i")) continue;
          const bounds = element.getBoundingClientRect();
          if (bounds.bottom <= 0 || bounds.top >= innerHeight || bounds.right <= 0 || bounds.left >= innerWidth || !element.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
          const style = getComputedStyle(element);
          const foreground = paint(element, parse(style.color));
          const background = paint(element);
          const size = parseFloat(style.fontSize);
          const weight = Number.parseInt(style.fontWeight, 10) || 400;
          const minimum = size >= 24 || (size >= 18.66 && weight >= 600) ? 3 : 4.5;
          const measured = ratio(foreground, background);
          if (measured + .001 < minimum) result.push(`${element.tagName.toLowerCase()}.${element.className}: ${measured.toFixed(2)} < ${minimum}`);
        }
        return result;
      });
      sectionFailures.forEach(failure => failures.add(failure));
    }
    await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    expect(await page.evaluate(() => (window as Window & { __islandCls?: number }).__islandCls ?? 0)).toBeLessThanOrEqual(.01);
    expect([...failures]).toEqual([]);
  });

  test(`contenu complet sans JavaScript (${locale})`, async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto(local(home));
    await expect(page.locator("#ile path[d]")).toHaveCount(227);
    await expect(page.locator(".ring article:not([aria-hidden])")).toHaveCount(10);
    await expect(page.locator("#noms li")).toHaveCount(5);
    await expect(page.locator("#etages li")).toHaveCount(3);
    await expect(page.locator(".qa details")).toHaveCount(8);
    await context.close();
  });
}
