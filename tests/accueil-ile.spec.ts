import { readFile } from "node:fs/promises";
import { CAL_LINK_COMMISSION, CAL_LINK_COMMISSION_EN } from "../site.config";
import { HOME_ISLAND_TEXTS } from "../src/system/home-island-texts.generated";
import { test, expect } from "./network-deny.setup";

const BASE = process.env.QA_BASE_URL ?? "http://127.0.0.1:3210";
const local = (path: string) => new URL(path, BASE).href;
const ANCHORS = ["haut", "references", "partenaires", "team", "terrain", "in-the-field", "offres", "offers", "services", "technologies", "en-production", "in-production", "ce-qui-change", "what-changes", "parcours", "path", "mesures", "measurements", "contact", "reservation", "questions"];
const SECTION_ORDER = ["hero", "man", "clients", "etages", "cib", "dit", "chemin", "eq", "presse", "contact", "questions", "fin"];

test.use({ serviceWorkers: "block" });

test.beforeEach(async ({ page }) => {
  const sdk = await readFile("node_modules/@calcom/embed-core/dist/embed/embed.js", "utf8");
  await page.route("**/embed/embed.js", route => route.fulfill({ contentType: "application/javascript", body: sdk }));
  await page.route(/^https:\/\/app\.cal\.com\/paul-larmaraud\/(?:audit|ai-strategy-meeting)\/embed\?.*$/, route => {
    const url = new URL(route.request().url());
    expect(url.hostname).toBe("app.cal.com");
    expect(url.pathname).toMatch(/^\/paul-larmaraud\/(?:audit|ai-strategy-meeting)\/embed$/);
    return route.fulfill({
    contentType: "text/html",
    body: `<!doctype html><html><head><style>html,body{margin:0}main{height:1200px;background:#fff}</style></head>
      <body><main>Calendrier local</main><script>
        const send=(type,data={})=>parent.postMessage({fullType:"CAL:commission:"+type,data},"*");
        send("__iframeReady");send("__dimensionChanged",{iframeHeight:720});send("linkReady");
      </script></body></html>`,
    });
  });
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
    await expect(page.locator("#island-label-layer > .nom")).toHaveCount(16);
    expect(await page.locator("#ile").evaluate(node => node.lastElementChild?.id)).toBe("island-label-layer");
    await expect(page.locator(".ring article")).toHaveCount(40);
    await expect(page.locator("#noms li")).toHaveCount(5);
    await expect(page.locator("#etages li")).toHaveCount(3);
    await expect(page.locator("#etages .screen-line")).toHaveCount(9);
    await expect(page.locator(".qa details")).toHaveCount(8);
    await expect(page.locator(".qa details").first()).toHaveAttribute("open", "");
    for (const id of ANCHORS) await expect(page.locator(`#${id}`), id).toHaveCount(1);

    await expect(page.locator("h1")).toHaveText(copy.H1.join(" ").replaceAll("*", ""));
    expect(await page.locator("h1").evaluate(node => node.textContent)).toBe(copy.H1.join(" ").replaceAll("*", ""));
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

  test(`retours du titre identiques avec la fonte de repli et General Sans (${locale})`, async ({ page }) => {
    await page.goto(local(home));
    await page.evaluate(() => document.fonts.load('500 42px "General Sans"'));
    const expectedLines = locale === "fr"
      ? ["Vous suivez chaque", "commande jusqu’à", "la facturation.", "Vos équipes", "partagent les", "mêmes chiffres."]
      : ["Track every order", "through to invoicing.", "Your teams", "work from", "the same figures."];
    for (let width = 320; width <= 430; width += 10) {
      await page.setViewportSize({ width, height: 900 });
      const measure = async (family: string) => page.locator("#island-title").evaluate((title, fontFamily) => {
        const element = title as HTMLElement;
        element.style.fontFamily = fontFamily;
        const lines = [...element.querySelectorAll<HTMLElement>(".hero-title-line")];
        const topsFor = (line: HTMLElement) => {
          const range = document.createRange();
          range.selectNodeContents(line);
          return new Set([...range.getClientRects()].map(rect => Math.round(rect.top * 10) / 10));
        };
        return {
          lineCount: new Set(lines.flatMap(line => [...topsFor(line)])).size,
          lines: lines.map(line => line.textContent?.trim()),
          phrases: [...element.querySelectorAll<HTMLElement>(".hero-title-phrase")].map(phrase =>
            [...phrase.querySelectorAll<HTMLElement>(".hero-title-line")]
              .map(line => line.textContent?.trim())
              .filter(Boolean)
              .join(" ")
              .replace(/\s+/g, " "),
          ),
          wrappedSegments: lines.filter(line => topsFor(line).size !== 1).map(line => line.textContent?.trim()),
          overflowingSegments: lines.filter(line => line.scrollWidth > line.clientWidth + 1).map(line => line.textContent?.trim()),
          accentColors: [...element.querySelectorAll("em")].map(mark => getComputedStyle(mark).color),
          fontSize: getComputedStyle(element).fontSize,
        };
      }, family);
      const fallback = await measure('"General Sans Fallback", Arial, sans-serif');
      const general = await measure('"General Sans", sans-serif');
      expect(fallback.lines, `fallback at ${width}px`).toEqual(expectedLines);
      expect(general.lines, `General Sans at ${width}px`).toEqual(expectedLines);
      expect(fallback.phrases, `fallback phrases at ${width}px`).toEqual(copy.H1.map(phrase => phrase.replaceAll("*", "")));
      expect(general.phrases, `General Sans phrases at ${width}px`).toEqual(copy.H1.map(phrase => phrase.replaceAll("*", "")));
      expect(fallback.lineCount, `fallback at ${width}px`).toBe(expectedLines.length);
      expect(general.lineCount, `General Sans at ${width}px`).toBe(expectedLines.length);
      expect(fallback.wrappedSegments, `fallback at ${width}px`).toEqual([]);
      expect(general.wrappedSegments, `General Sans at ${width}px`).toEqual([]);
      expect(fallback.overflowingSegments, `fallback at ${width}px`).toEqual([]);
      expect(general.overflowingSegments, `General Sans at ${width}px`).toEqual([]);
      expect(new Set(general.accentColors).size, `accent at ${width}px`).toBe(1);
      if (width === 390) expect(Number.parseFloat(general.fontSize)).toBeCloseTo(37.44, 1);
    }
    await page.setViewportSize({ width: 800, height: 900 });
    const natural = await page.locator("#island-title").evaluate(title => {
      const phrases = [...title.querySelectorAll<HTMLElement>(".hero-title-phrase")];
      const lineSegments = [...title.querySelectorAll<HTMLElement>(".hero-title-line")];
      const range = document.createRange();
      range.selectNodeContents(title);
      const lineTops = new Set([...range.getClientRects()].map(rect => Math.round(rect.top)));
      return {
        phraseCount: phrases.length,
        phraseDisplays: phrases.map(phrase => getComputedStyle(phrase).display),
        segmentDisplays: lineSegments.map(line => getComputedStyle(line).display),
        lineCount: lineTops.size,
      };
    });
    expect(natural.phraseCount).toBe(2);
    expect(natural.phraseDisplays).toEqual(["block", "block"]);
    expect(new Set(natural.segmentDisplays)).toEqual(new Set(["inline"]));
    expect(natural.lineCount, "800px revient à la composition naturelle de la maquette").toBeLessThan(7);
  });

  test(`les étapes de l’île restent les cibles tactiles visibles (${locale})`, async ({ page }) => {
    for (const width of [320, 390, 800, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(local(home));
      await page.locator("#pas").evaluate(node => node.scrollIntoView({ block: "center", behavior: "auto" }));
      for (const button of await page.locator("#pas button").all()) {
        expect(await button.evaluate(node => {
          const box = node.getBoundingClientRect();
          const target = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
          return target === node || node.contains(target);
        }), `${width}px: le centre de chaque étape touche son bouton`).toBe(true);
      }
      const geometry = await page.locator(".hero").evaluate(hero => {
        const legend = hero.querySelector<HTMLElement>(".leg")?.getBoundingClientRect();
        const steps = hero.querySelector<HTMLElement>("#pas")?.getBoundingClientRect();
        if (!legend || !steps) throw new Error("Légende ou étapes absentes");
        const overlap = (first: DOMRect, second: DOMRect) =>
          Math.min(first.right, second.right) - Math.max(first.left, second.left) > .5 &&
          Math.min(first.bottom, second.bottom) - Math.max(first.top, second.top) > .5;
        return {
          legendBottom: legend.bottom,
          stepsTop: steps.top,
          coveredIslands: [...hero.querySelectorAll<SVGGElement>("#ile .z[role='button']")]
            .filter(zone => overlap(legend, zone.getBoundingClientRect()))
            .map(zone => zone.getAttribute("aria-label")),
        };
      });
      expect(geometry.legendBottom, `${width}px: la légende finit avant les étapes`).toBeLessThanOrEqual(geometry.stepsTop + .5);
      expect(geometry.coveredIslands, `${width}px: la légende ne recouvre aucun lieu ni îlot`).toEqual([]);
    }
  });

  for (const width of [320, 360, 390, 430, 800, 1440]) test(`la légende réserve sa variante la plus haute à ${width}px (${locale})`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(local(home));
    const legend = page.locator(".hero .leg");
    const heights: number[] = [];
    const record = async () => {
      await expect(page.locator(".legend-variant.active:not([aria-hidden='true'])")).toHaveCount(1);
      heights.push((await legend.boundingBox())?.height ?? 0);
    };
    await record();
    for (const button of await page.locator("#pas button").all()) {
      await button.click();
      await record();
    }
    for (const zone of await page.locator("#ile .z[role='button']").all()) {
      await zone.focus();
      await record();
    }
    expect(Math.max(...heights) - Math.min(...heights)).toBeLessThanOrEqual(1);
    expect(Math.min(...heights)).toBeGreaterThan(0);
  });

  test(`la dernière source connue atteint Cal.com avant son montage (${locale})`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 800 });
    for (const source of ["rdv-nav", "accueil-hero", "rdv-parcours", "rdv-fin"] as const) {
      await page.goto(local(`${home}?utm_campaign=qa&utm_content=campaign-card&utm_custom=kept`));
      await page.locator(`a[href*="source=${source}"]:visible`).first().click();
      await expect(page.locator("#contact")).toBeInViewport();
      const frame = page.locator("#contact iframe");
      await expect(frame).toBeVisible();
      const sourceUrl = await frame.getAttribute("src");
      const url = new URL(sourceUrl ?? "", BASE);
      expect(url.searchParams.get("metadata[source]")).toBe(source);
      expect(url.searchParams.get("utm_campaign")).toBe("qa");
      expect(url.searchParams.get("utm_content")).toBe("campaign-card");
      const nextSource = source === "rdv-nav" ? "rdv-fin" : "rdv-nav";
      await page.locator(`a[href*="source=${nextSource}"]:visible`).first().click();
      await expect(frame).toHaveAttribute("src", sourceUrl ?? "");
    }
    await page.goto(local(`${home}?utm_campaign=qa`));
    await page.locator("#contact").scrollIntoViewIfNeeded();
    const defaultUrl = new URL(await page.locator("#contact iframe").getAttribute("src") ?? "", BASE);
    expect(defaultUrl.searchParams.get("metadata[source]")).toBe("accueil-hero");

    await page.goto(local(`${home}?source=linkedin&utm_campaign=qa&utm_content=arrival-card`));
    await page.locator("#contact").scrollIntoViewIfNeeded();
    const arrivalUrl = new URL(await page.locator("#contact iframe").getAttribute("src") ?? "", BASE);
    expect(arrivalUrl.searchParams.get("metadata[source]")).toBe("linkedin");
    expect(arrivalUrl.searchParams.get("utm_campaign")).toBe("qa");
    expect(arrivalUrl.searchParams.get("utm_content")).toBe("arrival-card");

    await page.goto(local(home));
    await page.locator('a[href*="source=rdv-nav"]:visible').first().click();
    const nakedClickUrl = new URL(await page.locator("#contact iframe").getAttribute("src") ?? "", BASE);
    expect(nakedClickUrl.searchParams.get("metadata[source]")).toBe("rdv-nav");
    expect(nakedClickUrl.searchParams.get("utm_content")).toBe("rdv-nav");

    await page.goto(local(`${home}?source=linkedin`));
    await page.locator('a[href*="source=rdv-nav"]:visible').first().click();
    const attributedClickUrl = new URL(await page.locator("#contact iframe").getAttribute("src") ?? "", BASE);
    expect(attributedClickUrl.searchParams.get("metadata[source]")).toBe("rdv-nav");
    expect(attributedClickUrl.searchParams.get("utm_content")).toBe("rdv-nav");

    await page.goto(local(`${home}?source=linkedin`));
    await page.locator("#contact").scrollIntoViewIfNeeded();
    const attributedArrivalUrl = new URL(await page.locator("#contact iframe").getAttribute("src") ?? "", BASE);
    expect(attributedArrivalUrl.searchParams.get("metadata[source]")).toBe("linkedin");
    expect(attributedArrivalUrl.searchParams.get("utm_content")).toBe("linkedin");
  });

  for (const width of [390, 800, 1440]) test(`la classe JavaScript ne change aucune hauteur de scène à ${width}px (${locale})`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(local(home));
    const root = page.locator("main.island-home");
    await expect(root).toHaveClass(/\bjs\b/);
    const selectors = [".hero", ".ring", "#clients", "#etages", ".island-islets-fallback"];
    const read = () => root.evaluate((node, measuredSelectors) => Object.fromEntries(measuredSelectors.map(selector => {
      const element = node.querySelector<HTMLElement>(selector);
      if (!element) throw new Error(`Missing ${selector}`);
      return [selector, element.getBoundingClientRect().height];
    })), selectors);
    const mounted = await read();
    await root.evaluate(node => node.classList.remove("js"));
    const beforeModule = await read();
    for (const selector of selectors) expect(beforeModule[selector], selector).toBeCloseTo(mounted[selector], 0);
    expect(beforeModule[".island-islets-fallback"]).toBeLessThanOrEqual(1);
    await root.evaluate(node => node.classList.add("js"));
  });

  test(`les anciennes ancres gardent la requête et cadrent leur section (${locale})`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 800 });
    for (const anchor of ANCHORS) {
      await page.goto(local(`${home}?source=x&utm_campaign=y#${anchor}`), { waitUntil: "domcontentloaded" });
      const current = new URL(page.url());
      expect(current.searchParams.get("source")).toBe("x");
      expect(current.searchParams.get("utm_campaign")).toBe("y");
      expect(current.hash).toBe(`#${anchor}`);
      expect(await page.locator(`#${anchor}`).evaluate(node => {
        const section = node.closest("section") ?? node;
        const bounds = section.getBoundingClientRect();
        return bounds.bottom > 0 && bounds.top < innerHeight;
      }), anchor).toBe(true);
    }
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
    const readPlaceLabels = () => page.locator("#island-label-layer .nom[data-label-stage]").evaluateAll(nodes => nodes.map(node => {
      const rect = node.querySelector("rect");
      const text = node.querySelector("text");
      return { label: text?.textContent?.trim(), fill: rect ? getComputedStyle(rect).fill : "", opacity: rect ? getComputedStyle(rect).fillOpacity : "", textFill: text ? getComputedStyle(text).fill : "", active: node.classList.contains("vif") };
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
    expect(await page.locator("#etages li").evaluateAll(nodes => nodes.every(node => getComputedStyle(node).opacity === "1"))).toBe(true);
    const layerStyles = await page.locator("#etages li").evaluateAll(nodes => nodes.map(node => ({
      active: node.classList.contains("on"),
      color: getComputedStyle(node).color,
      border: getComputedStyle(node).borderTopColor,
    })));
    expect(layerStyles.find(item => item.active)?.color).not.toBe(layerStyles.find(item => !item.active)?.color);
    expect(layerStyles.find(item => item.active)?.border).not.toBe(layerStyles.find(item => !item.active)?.border);

    const calendarStage = page.locator("#contact .cal-embed-stage");
    await calendarStage.scrollIntoViewIfNeeded();
    const frame = page.locator("#contact .cal-embed-stage iframe");
    await expect(frame).toBeVisible();
    const frameUrl = new URL(await frame.getAttribute("src") ?? "", BASE);
    expect(frameUrl.pathname).toBe(`/${locale === "fr" ? CAL_LINK_COMMISSION : CAL_LINK_COMMISSION_EN}/embed`);
    expect(frameUrl.searchParams.get("theme")).toBe("light");
    await expect(calendarStage).toHaveCSS("background-color", "rgb(255, 255, 255)");
    await expect(page.locator("#contact .cal-inline-container")).toHaveCount(1);
    await expect(calendarStage).toHaveCSS("overflow-y", "auto");
    const calendarBefore = (await calendarStage.boundingBox())!;
    const frameBefore = (await frame.boundingBox())!;
    expect(calendarBefore.height).toBeLessThanOrEqual(720);
    expect(frameBefore.y).toBeCloseTo(calendarBefore.y, 0);
    const embeddedFrame = page.frames().find(candidate => candidate.url().includes("app.cal.com/"));
    expect(embeddedFrame).toBeDefined();
    await embeddedFrame!.evaluate(() => parent.postMessage({ fullType: "CAL:commission:__dimensionChanged", data: { iframeHeight: 1200 } }, "*"));
    await expect.poll(async () => (await frame.boundingBox())!.height).toBeGreaterThan(frameBefore.height);
    const calendarAfter = (await calendarStage.boundingBox())!;
    const frameAfter = (await frame.boundingBox())!;
    expect(calendarAfter.height).toBeCloseTo(calendarBefore.height, 0);
    expect(frameAfter.y).toBeCloseTo(calendarAfter.y, 0);
    expect(await calendarStage.evaluate(node => node.scrollTop)).toBe(0);
    const bottomReachability = await calendarStage.evaluate(node => {
      const frame = node.querySelector<HTMLIFrameElement>("iframe");
      if (!frame) return { fits: false, reached: false };
      const stageBox = node.getBoundingClientRect();
      const frameBox = frame.getBoundingClientRect();
      if (frameBox.bottom <= stageBox.bottom + 1) return { fits: true, reached: true };
      const scrollers = [node, ...node.querySelectorAll<HTMLElement>("*")].filter(candidate => {
        const overflowY = getComputedStyle(candidate).overflowY;
        return candidate.contains(frame) && candidate.scrollHeight > candidate.clientHeight && (overflowY === "auto" || overflowY === "scroll");
      });
      for (const scroller of scrollers) {
        scroller.scrollTop = scroller.scrollHeight;
        if (frame.getBoundingClientRect().bottom <= scroller.getBoundingClientRect().bottom + 1 &&
          scroller.scrollTop + scroller.clientHeight >= scroller.scrollHeight - 1) {
          return { fits: false, reached: true };
        }
      }
      return { fits: false, reached: false };
    });
    expect(bottomReachability.reached, "le bas de l’iframe tient dans la scène ou devient atteignable en la faisant défiler").toBe(true);
  });

  for (const width of [360, 390, 800, 1440]) test(`chaque étiquette active reste lisible et cadrée à ${width}px (${locale})`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(local(home));
    await expect(page.locator("main.island-home")).toHaveClass(/\bjs\b/);
    const zones = page.locator("#ile .z[role=button]");
    await expect(zones).toHaveCount(16);
    for (let index = 0; index < await zones.count(); index += 1) {
      const zone = zones.nth(index);
      await zone.focus();
      await expect(zone).toHaveClass(/vif/);
      if (width <= 820) {
        await expect.poll(() => page.locator("#ile .nom").evaluateAll(nodes => nodes.filter(node => Number.parseFloat(getComputedStyle(node).opacity) >= .99).length)).toBe(1);
      } else {
        await expect.poll(() => page.locator("#ile .nom").evaluateAll(nodes => nodes.every(node => Number.parseFloat(getComputedStyle(node).opacity) >= .99))).toBe(true);
        await expect.poll(() => page.locator("#island-label-layer .nom").evaluateAll(nodes => {
          const fills = nodes.map(node => getComputedStyle(node.querySelector("rect")!).fill);
          const activeIndex = nodes.findIndex(node => node.classList.contains("vif"));
          return activeIndex >= 0 && fills.filter(fill => fill === fills[activeIndex]).length === 1;
        })).toBe(true);
      }
      const ownerId = await zone.getAttribute("data-label-owner");
      expect(ownerId).not.toBeNull();
      const label = page.locator(`#island-label-layer .nom[data-label-owner="${ownerId}"]`);
      await expect(label).toHaveCount(1);
      await expect.poll(() => label.evaluate(node => {
        const text = node.querySelector<SVGTextElement>("text");
        const matrix = text?.getScreenCTM();
        const box = node.getBoundingClientRect();
        const displayedSize = text && matrix ? Number.parseFloat(getComputedStyle(text).fontSize) * Math.hypot(matrix.a, matrix.b) : 0;
        return box.left >= 8 && box.top >= 8 && box.right <= innerWidth - 8 && box.bottom <= innerHeight - 8 && (innerWidth <= 820 ? displayedSize >= 13 && displayedSize <= 14.5 : displayedSize >= 16);
      })).toBe(true);
    }
  });

  for (const width of [1024, 1440, 1920]) test(`noms de l’île dégagés à ${width}px (${locale})`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(local(home));
    await page.evaluate(() => document.fonts.ready);
    const layer = page.locator("#island-label-layer");
    await expect(layer).toHaveAttribute("data-layout-ready", "desktop");
    await expect(layer.locator(":scope > .nom")).toHaveCount(16);
    expect(await page.locator("#ile").evaluate(node => node.lastElementChild?.id)).toBe("island-label-layer");
    expect(await page.locator("#ile").evaluate(svg => {
      type Box = { left: number; right: number; top: number; bottom: number };
      const margin = 4;
      const box = (rect: DOMRect): Box => ({ left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom });
      const overlaps = (first: Box, second: Box) =>
        first.left < second.right + margin && first.right > second.left - margin &&
        first.top < second.bottom + margin && first.bottom > second.top - margin;
      const pointTouches = (target: Box, point: DOMPoint) =>
        point.x >= target.left - margin && point.x <= target.right + margin &&
        point.y >= target.top - margin && point.y <= target.bottom + margin;
      const sample = (path: SVGPathElement, from = 0, to = 1) => {
        const matrix = path.getScreenCTM();
        if (!matrix) return [];
        const length = path.getTotalLength();
        return Array.from({ length: 101 }, (_, index) => {
          const point = path.getPointAtLength(length * (from + (to - from) * index / 100));
          return new DOMPoint(point.x, point.y).matrixTransform(matrix);
        });
      };
      const labels = [...svg.querySelectorAll<SVGGElement>("#island-label-layer > .nom")].map(label => ({
        name: label.querySelector("text")?.textContent ?? "?",
        bounds: box((label.querySelector("rect") ?? label).getBoundingClientRect()),
      }));
      const failures: string[] = [];
      labels.forEach((label, index) => labels.slice(index + 1).forEach(other => {
        if (overlaps(label.bounds, other.bounds)) failures.push(`labels:${label.name}/${other.name}`);
      }));
      const buildings = [...svg.querySelectorAll<SVGGraphicsElement>(".b-blanc,.b-ciel,.b-aqua,.b-encre,.b-canard,.b-chaud")]
        .map(building => box(building.getBoundingClientRect()));
      labels.forEach(label => buildings.forEach((building, index) => {
        if (overlaps(label.bounds, building)) failures.push(`building:${label.name}/${index}`);
      }));
      const bridgePoints = [...svg.querySelectorAll<SVGPathElement>(".pont")].flatMap(path => sample(path));
      labels.forEach(label => bridgePoints.forEach((point, index) => {
        if (pointTouches(label.bounds, point)) failures.push(`bridge:${label.name}/${index}`);
      }));
      const routes = [...svg.querySelectorAll<SVGPathElement>(".mer-route")];
      for (const zone of svg.querySelectorAll<SVGGElement>(".isle[data-boat-from][data-boat-to]")) {
        const land = zone.querySelector<SVGGraphicsElement>(".ilot .terre");
        const hull = zone.querySelector<SVGGraphicsElement>(".coque");
        const boat = hull?.parentElement instanceof SVGGElement ? hull.parentElement : null;
        if (!land || !boat) continue;
        const island = land.getBBox();
        const center = { x: island.x + island.width / 2, y: island.y + island.height / 2 };
        const route = routes.reduce((nearest, candidate) => {
          const nearestStart = nearest.getPointAtLength(0);
          const candidateStart = candidate.getPointAtLength(0);
          return Math.hypot(candidateStart.x - center.x, candidateStart.y - center.y) <
              Math.hypot(nearestStart.x - center.x, nearestStart.y - center.y) ? candidate : nearest;
        });
        const boatBounds = boat.getBoundingClientRect();
        const scale = Math.hypot(route.getScreenCTM()?.a ?? 1, route.getScreenCTM()?.b ?? 0);
        const points = sample(route, Number(zone.dataset.boatFrom), Number(zone.dataset.boatTo));
        points.forEach((point, index) => {
          const movingBoat = {
            left: point.x - boatBounds.width / 2,
            right: point.x + boatBounds.width / 2,
            top: point.y + 4 * scale - boatBounds.height,
            bottom: point.y + 4 * scale,
          };
          labels.forEach(label => {
            if (overlaps(label.bounds, movingBoat)) failures.push(`boat:${label.name}/${zone.dataset.islandIndex}/${index}`);
          });
        });
      }
      return [...new Set(failures)];
    })).toEqual([]);
    const directed = async (index: string) => page.locator(`#ile .isle[data-island-index='${index}']`).evaluate(zone => {
      const ownerId = (zone as SVGGElement).dataset.labelOwner;
      const label = document.querySelector<SVGGElement>(`#island-label-layer .nom[data-label-owner="${ownerId}"]`);
      return Number(label?.dataset.layoutX ?? 0);
    });
    expect(await directed("3")).toBeLessThan(0);
    expect(await directed("1")).toBeGreaterThan(0);
  });

  test(`le film automatique cadre son étiquette sans focus (${locale})`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await page.goto(local(home));
    await page.waitForTimeout(4300);
    expect(await page.evaluate(() => !document.activeElement?.closest("#ile"))).toBe(true);
    const label = page.locator("#island-label-layer .nom.vif");
    await expect(label).toHaveCount(1);
    await expect.poll(() => label.evaluate(node => {
      const text = node.querySelector<SVGTextElement>("text");
      const matrix = text?.getScreenCTM();
      const box = node.getBoundingClientRect();
      const displayedSize = text && matrix ? Number.parseFloat(getComputedStyle(text).fontSize) * Math.hypot(matrix.a, matrix.b) : 0;
      return box.left >= 8 && box.top >= 8 && box.right <= innerWidth - 8 && box.bottom <= innerHeight - 8 && displayedSize >= 13 && displayedSize <= 14.5;
    })).toBe(true);
  });

  for (const width of [390, 800]) test(`clients en trois rangées à ${width}px (${locale})`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(local(home));
    const section = page.locator("#clients");
    await section.evaluate(node => scrollTo({ top: node.getBoundingClientRect().top + scrollY + 1, behavior: "instant" }));
    const title = (await section.locator("h2").boundingBox())!;
    const names = (await section.locator(".noms").boundingBox())!;
    const logo = (await section.locator("#pl").boundingBox())!;
    const text = (await section.locator("#pt").boundingBox())!;
    expect(names.y).toBeGreaterThanOrEqual(title.y + title.height - 1);
    expect(names.width).toBeGreaterThanOrEqual(Math.max(logo.width, text.width) * 1.8);
    expect(logo.y).toBeGreaterThanOrEqual(names.y + names.height - 1);
    expect(text.y).toBeCloseTo(logo.y, 0);
    expect(logo.x + logo.width).toBeLessThanOrEqual(text.x + 1);
  });

  for (const [width, height] of [[360, 640], [390, 664], [390, 844], [800, 1100], [844, 390], [1280, 600]] as const) {
    for (const reduced of [false, true]) test(`scènes entières à ${width}×${height}, mouvement ${reduced ? "réduit" : "normal"} (${locale})`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.emulateMedia({ reducedMotion: reduced ? "reduce" : "no-preference" });
      await page.goto(local(home));
      await page.evaluate(() => document.fonts.ready);
      await page.addStyleTag({ content: ".island-home *{transition:none!important;animation:none!important}" });

      for (const id of ["clients", "etages"] as const) {
        const section = page.locator(`#${id}`);
        await section.evaluate(node => scrollTo({ top: node.getBoundingClientRect().top + scrollY + 1, behavior: "instant" }));
        await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
        const scene = section.locator(":scope > div");
        const staticScene = await scene.evaluate(node => getComputedStyle(node).position !== "sticky");
        if (height < 620 || reduced) expect(staticScene, `${id} must stop sticking`).toBe(true);
        const sceneBox = (await scene.boundingBox())!;
        const navBox = (await page.locator(".island-home .nav").boundingBox())!;
        if (!staticScene) {
          expect(sceneBox.y).toBeGreaterThanOrEqual(navBox.y - 1);
          expect((await section.locator("h2").boundingBox())!.y).toBeGreaterThanOrEqual(navBox.y + navBox.height - 1);
        }

        if (id === "clients" && staticScene && (width <= 820 || height < 620)) {
          await expect(section.locator(".client-static article")).toHaveCount(5);
          for (const hidden of await section.locator("#pl, .noms, #pt").all()) await expect(hidden).toBeHidden();
          if (reduced && width <= 820) {
            expect(await section.locator(".client-static article > p").evaluateAll(nodes => nodes.map(node => getComputedStyle(node).fontSize))).toEqual(Array(5).fill("17px"));
          }
          for (const article of await section.locator(".client-static article").all()) {
            await expect(article).toBeVisible();
            const parts = await article.locator(":scope > h3, :scope > span, :scope > p").evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect()));
            expect(parts).toHaveLength(3);
            expect(parts[1].top).toBeGreaterThanOrEqual(parts[0].bottom - 1);
            expect(parts[2].top).toBeGreaterThanOrEqual(parts[1].bottom - 1);
          }
        }
        if (id === "clients" && !staticScene) {
          const logo = section.locator("#pl > .on");
          const image = logo.locator("img");
          const logoBox = (await logo.boundingBox())!;
          const imageBox = (await image.boundingBox())!;
          expect(imageBox.x).toBeGreaterThanOrEqual(logoBox.x - 1);
          expect(imageBox.x + imageBox.width).toBeLessThanOrEqual(logoBox.x + logoBox.width + 1);
          expect(imageBox.y).toBeGreaterThanOrEqual(logoBox.y - 1);
          expect(imageBox.y + imageBox.height).toBeLessThanOrEqual(logoBox.y + logoBox.height + 1);
        }

        const contentSelector = id === "clients"
          ? staticScene && (width <= 820 || height < 620) ? ".client-static article" : "h2, .noms li.on, #pl > .on, #pt > .on"
          : staticScene ? "h2, svg, ol > li" : "h2, svg, ol > li.on";
        const geometry = await section.locator(contentSelector).evaluateAll(nodes => {
          const visible = nodes.filter(node => node.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }));
          const boxes = visible.map(node => ({ label: `${node.tagName}.${(node as HTMLElement).className}`, box: node.getBoundingClientRect() }));
          const overlaps = boxes.flatMap((first, index) => boxes.slice(index + 1).flatMap(second => {
            const width = Math.min(first.box.right, second.box.right) - Math.max(first.box.left, second.box.left);
            const height = Math.min(first.box.bottom, second.box.bottom) - Math.max(first.box.top, second.box.top);
            return width > 1 && height > 1 ? [`${first.label}/${second.label}: ${width}×${height}`] : [];
          }));
          return { count: boxes.length, overlaps, boxes: boxes.map(item => ({ left: item.box.left, right: item.box.right, top: item.box.top, bottom: item.box.bottom })) };
        });
        expect(geometry.count).toBeGreaterThan(id === "clients" && !staticScene ? 3 : 2);
        expect(geometry.overlaps).toEqual([]);
        for (const box of geometry.boxes) {
          expect(box.left).toBeGreaterThanOrEqual(sceneBox.x - 1);
          expect(box.right).toBeLessThanOrEqual(sceneBox.x + sceneBox.width + 1);
          expect(box.top).toBeGreaterThanOrEqual(sceneBox.y - 1);
          expect(box.bottom).toBeLessThanOrEqual(sceneBox.y + sceneBox.height + 1);
        }
        if (id === "etages" && width <= 820) {
          const drawing = await section.locator(".et").evaluateAll(nodes => {
            const boxes = nodes.filter(node => Number.parseFloat(getComputedStyle(node).opacity) > .01).map(node => node.getBoundingClientRect());
            return {
              left: Math.min(...boxes.map(box => box.left)), right: Math.max(...boxes.map(box => box.right)),
              top: Math.min(...boxes.map(box => box.top)), bottom: Math.max(...boxes.map(box => box.bottom)),
            };
          });
          const svgBox = (await section.locator("svg").boundingBox())!;
          const titleBox = (await section.locator("h2").boundingBox())!;
          const listBox = (await section.locator("ol").boundingBox())!;
          expect(drawing.left).toBeGreaterThanOrEqual(svgBox.x - 1);
          expect(drawing.right).toBeLessThanOrEqual(svgBox.x + svgBox.width + 1);
          expect(drawing.top).toBeGreaterThanOrEqual(Math.max(svgBox.y, titleBox.y + titleBox.height) - 1);
          expect(drawing.bottom).toBeLessThanOrEqual(Math.min(svgBox.y + svgBox.height, listBox.y) + 1);
          if (width === 800 && height === 1100 && !reduced) {
            for (const progress of [.25, .6]) {
              await section.evaluate((node, value) => {
                const bounds = node.getBoundingClientRect();
                const top = scrollY + bounds.top;
                scrollTo({ top: top + value * (bounds.height - innerHeight), behavior: "instant" });
              }, progress);
              await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
              const arrivingTop = await section.locator(".et").evaluateAll(nodes => Math.min(...nodes
                .filter(node => Number.parseFloat(getComputedStyle(node).opacity) > .01)
                .map(node => node.getBoundingClientRect().top)));
              const currentTitle = (await section.locator("h2").boundingBox())!;
              expect(arrivingTop).toBeGreaterThanOrEqual(currentTitle.y + currentTitle.height + 8 - 1);
            }
          }
        }
      }

      if (reduced) {
        const cards = page.locator(".ring article:not([aria-hidden])");
        await expect(cards).toHaveCount(10);
        const overlaps = await cards.evaluateAll(nodes => nodes.flatMap((first, index) => nodes.slice(index + 1).flatMap(second => {
          const a = first.getBoundingClientRect(), b = second.getBoundingClientRect();
          const overlapX = Math.min(a.right, b.right) - Math.max(a.left, b.left);
          const overlapY = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
          return overlapX > 1 && overlapY > 1 ? [`${index}`] : [];
        })));
        expect(overlaps).toEqual([]);
      }
    });
  }

  for (const width of [1440, 390]) test(`îlots à la souris et au clavier à ${width}px (${locale})`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto(local(home));
    const firstPlace = page.locator("#ile [data-z='1']");
    await firstPlace.hover();
    await expect(firstPlace).toHaveClass(/vif/);
    await expect(page.locator(".legend-variant.active b")).toContainText(copy.ILE1[0]);
    await page.mouse.move(0, 0);
    await firstPlace.focus();
    await expect(firstPlace).toHaveClass(/vif/);
    await page.keyboard.press("Enter");
    await expect(page.locator(".legend-variant.active b")).toContainText(copy.ILE1[0]);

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
      const ownerId = await islet.getAttribute("data-label-owner");
      expect(ownerId).not.toBeNull();
      const label = page.locator(`#island-label-layer .nom[data-label-owner="${ownerId}"]`);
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
      const connector = page.locator(".hero .btn svg[data-connector='VS-CONNECTOR']");
      await expect(connector).toHaveCount(1);
      await expect(connector).toHaveAttribute("data-open", "true");
      const connectorBox = (await connector.boundingBox())!;
      expect(connectorBox.width).toBeCloseTo(16, 0);
      expect(connectorBox.height).toBeCloseTo(12, 0);
      await expect(connector.locator("path")).toHaveAttribute("fill", "none");
      await expect(connector.locator("path")).toHaveAttribute("stroke-width", "1.5");
      expect(Number.parseFloat(await connector.evaluate(node => getComputedStyle(node).marginRight))).toBeGreaterThanOrEqual(24);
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
      if (width === 1440) {
        if (locale === "fr") expect(Math.abs(heroAction.width - 277)).toBeLessThanOrEqual(2);
        for (const selector of [".nav", ".nav .languages", ".nav .btn", ".fin footer"]) {
          expect(await page.locator(selector).evaluate(node => getComputedStyle(node).fontSize), selector).toBe("16px");
        }
        const labelHeights = await page.locator("#ile .nom text").evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().height));
        expect(labelHeights.length).toBeGreaterThan(0);
        expect(Math.min(...labelHeights)).toBeGreaterThanOrEqual(16);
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
        const target = scrollY + bounds.top + bounds.height / 2 - innerHeight / 2;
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
          if (!element || !walker.currentNode.textContent?.trim() || element.closest("svg,script,style") || element.matches(".wm > i")) continue;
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

  for (const width of [390, 1440]) test(`contenu complet sans JavaScript à ${width}px (${locale})`, async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width, height: 800 } });
    const page = await context.newPage();
    await page.goto(local(home));
    await expect(page.locator("#ile path[d]")).toHaveCount(227);
    await expect(page.locator(".island-islets-fallback li")).toHaveCount(9);
    await expect(page.locator(".ring article")).toHaveCount(10);
    await expect(page.locator("#noms li")).toHaveCount(5);
    await expect(page.locator("#clients .logo")).toHaveCount(5);
    await expect(page.locator("#clients .txt")).toHaveCount(5);
    await expect(page.locator("#etages li")).toHaveCount(3);
    for (const selector of [".ring article", "#clients .logo", "#clients .txt", "#etages li", ".island-islets-fallback li"]) {
      expect(await page.locator(selector).evaluateAll(nodes => nodes.every(node => {
        const bounds = node.getBoundingClientRect();
        return bounds.width > 0 && bounds.height > 0 && getComputedStyle(node).visibility === "visible";
      }))).toBe(true);
    }
    const overlaps = await page.locator("#clients .logo, #clients .txt, #etages li").evaluateAll(nodes => nodes.flatMap((node, index) => nodes.slice(index + 1).filter(other => {
      const a = node.getBoundingClientRect();
      const b = other.getBoundingClientRect();
      return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
    }).map(other => `${node.className}/${other.className}`)));
    expect(overlaps).toEqual([]);
    for (const id of ["clients", "etages"]) expect((await page.locator(`#${id}`).boundingBox())!.height).toBeLessThan(3 * 800);
    await context.close();
  });

  test(`mouvement réduit stable et préférence remontée (${locale})`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 800 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(local(home));
    await page.locator("#ile").scrollIntoViewIfNeeded();
    const readDots = () => page.locator("#paq circle").evaluateAll(nodes => nodes.map(node => [node.getAttribute("cx"), node.getAttribute("cy")]));
    const reducedStart = await readDots();
    await page.waitForTimeout(1000);
    expect(await readDots()).toEqual(reducedStart);
    await expect(page.locator("main.island-home")).not.toHaveClass(/\bjs\b/);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await expect(page.locator("main.island-home")).toHaveClass(/\bjs\b/);
    const normalStart = await readDots();
    await page.waitForTimeout(1000);
    expect(await readDots()).not.toEqual(normalStart);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(page.locator("main.island-home")).not.toHaveClass(/\bjs\b/);
    const reducedAgain = await readDots();
    await page.waitForTimeout(1000);
    expect(await readDots()).toEqual(reducedAgain);
  });
}
