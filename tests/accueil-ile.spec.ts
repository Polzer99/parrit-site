import { readFile } from "node:fs/promises";
import { CAL_LINK_COMMISSION, CAL_LINK_COMMISSION_EN } from "../site.config";
import { HOME_ISLAND_TEXTS } from "../src/system/home-island-texts.generated";
import { BOOKING_CALL_COPY, BOOKING_COPY } from "../src/system/booking";
import { test, expect } from "./network-deny.setup";

const BASE = process.env.QA_BASE_URL ?? "http://127.0.0.1:3210";
const local = (path: string) => new URL(path, BASE).href;
const ANCHORS = ["haut", "references", "partenaires", "team", "terrain", "in-the-field", "offres", "offers", "services", "technologies", "en-production", "in-production", "ce-qui-change", "what-changes", "parcours", "path", "mesures", "measurements", "contact", "reservation", "questions"];
const SECTION_ORDER = ["hero", "man", "clients", "etages", "cib", "dit", "chemin", "eq", "presse", "contact", "questions", "fin"];

const calendarDocument = (signal?: "linkFailed") => `<!doctype html><html><head><style>html,body{margin:0}main{height:1200px;background:#fff}</style></head>
  <body><main>Calendrier local</main><script>
    const send=(type,data={})=>parent.postMessage({fullType:"CAL:commission:"+type,data},"*");
    send("__iframeReady");send("__dimensionChanged",{iframeHeight:720});${signal ? `setTimeout(()=>send("${signal}"),50);` : ""}
  </script></body></html>`;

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
    expect(await page.locator("#ile path[d]").evaluateAll(nodes => nodes.filter(node => !node.closest(".visitor-arrivals")).length)).toBe(227);
    await expect(page.locator("#ile .z[role=button]")).toHaveCount(16);
    await expect(page.locator("#island-label-layer > .nom")).toHaveCount(16);
    expect(await page.locator("#ile").evaluate(node => node.lastElementChild?.id)).toBe("island-label-layer");
    const expectedIslets = [
      [393, 166, copy.NOM_CABINETS[0]],
      [700, 162, copy.NOM_EXPERTS[0]],
      [986, 206, copy.NOM_INTERVENANTS[0]],
      [150, 236, copy.NOM_CHERCHEURS[0]],
      [1030, 334, copy.NOM_MARQUE[0]],
      [1046, 600, copy.NOM_STUDIOS[0]],
      [182, 648, copy.NOM_CONSULTANTS[0]],
      [800, 748, copy.NOM_INGENIEURS[0]],
      [470, 758, copy.NOM_DEVELOPPEURS[0]],
    ] as const;
    expect(await page.locator("#ile [data-ilot]").evaluateAll((nodes, expected) => nodes.map(node => {
      const island = node.querySelector<SVGGraphicsElement>(".ilot");
      if (!island) throw new Error("Îlot sans dessin");
      const bounds = island.getBBox();
      const center = [bounds.x + bounds.width / 2, bounds.y + bounds.height / 2];
      const nearest = expected.reduce((best, candidate) =>
        Math.hypot(candidate[0] - center[0], candidate[1] - center[1]) <
          Math.hypot(best[0] - center[0], best[1] - center[1]) ? candidate : best);
      return [nearest[0], nearest[1], node.getAttribute("data-ilot")];
    }).sort((first, second) => expected.findIndex(item => item[0] === first[0] && item[1] === first[1]) - expected.findIndex(item => item[0] === second[0] && item[1] === second[1])), expectedIslets)).toEqual(expectedIslets);
    const islandLabels = await page.locator("#ile [data-ilot]").evaluateAll(nodes => nodes.map(node => node.getAttribute("data-ilot")));
    expect(islandLabels).not.toEqual(expect.arrayContaining(["Courriels", "Factures", "Devis", "Emails", "Invoices", "Quotes"]));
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
    }))).toEqual(expectedSources.map((source) => ({
      label: copy.BOUTON[0],
      source, campaign: "qa", custom: "kept", hash: "#contact",
    })));
  });

  test(`General Sans et trois graisses seulement sur l’accueil (${locale})`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(local(home));
    await page.evaluate(() => document.fonts.ready);
    const typography = await page.locator("main.island-home").evaluate(root => {
      const failures: string[] = [];
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const text = walker.currentNode.textContent?.trim();
        const element = walker.currentNode.parentElement;
        if (!text || !element || element.closest("[aria-hidden='true'],script,style") || !element.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
        const style = getComputedStyle(element);
        if (!style.fontFamily.includes("General Sans")) failures.push(`family:${text}:${style.fontFamily}`);
        if (!["400", "500", "600"].includes(style.fontWeight)) failures.push(`weight:${text}:${style.fontWeight}`);
      }
      return failures;
    });
    expect(typography).toEqual([]);
    await expect(page.locator("#island-label-layer [data-label-kind='islet'] text")).toHaveCount(9);
    for (const label of await page.locator("#island-label-layer [data-label-kind='islet'] text").all()) {
      await expect(label).toHaveCSS("font-family", /General Sans/);
      await expect(label).toHaveCSS("font-weight", "600");
    }
  });

  test(`les visiteurs arrivent du large et le calque respecte le mouvement réduit (${locale})`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(local(home));
    const layer = page.locator("#ile .visitor-arrivals");
    await expect(layer).toHaveAttribute("aria-hidden", "true");
    await expect(layer).toHaveCSS("pointer-events", "none");
    await expect(layer.locator(".visitor-route")).toHaveCount(1);
    await expect(layer.locator(".visitor-boat")).toHaveCount(2);
    await expect(layer.locator(".visitor-boat .pers")).toHaveCount(2);
    const start = await layer.locator(".visitor-route").evaluate(path => {
      const route = path as SVGPathElement;
      const point = route.getPointAtLength(0);
      const matrix = route.getScreenCTM();
      const screen = matrix ? new DOMPoint(point.x, point.y).matrixTransform(matrix) : point;
      const svgBounds = route.ownerSVGElement?.getBoundingClientRect();
      return { x: point.x, y: point.y, screenX: screen.x, svgLeft: svgBounds?.left ?? 0 };
    });
    expect(start.screenX).toBeLessThanOrEqual(start.svgLeft);
    expect(start.y).toBeGreaterThan(236);
    expect(start.y).toBeLessThan(648);
    const rose = await page.locator("main.island-home").evaluate(root => {
      const probe = document.createElement("span");
      probe.style.color = "var(--home-rose)";
      root.append(probe);
      const color = getComputedStyle(probe).color;
      probe.remove();
      return color;
    });
    for (const sail of await layer.locator(".visitor-sail").all()) await expect(sail).toHaveCSS("fill", rose);
    await expect.poll(() => layer.locator(".visitor-boat").evaluateAll(nodes => nodes.filter(node => Number.parseFloat(getComputedStyle(node).opacity) > 0).length), { timeout: 950 }).toBeGreaterThan(0);
    const first = layer.locator(".visitor-boat").first();
    const firstX = (await first.boundingBox())!.x;
    await expect.poll(async () => (await first.boundingBox())?.x ?? firstX, { timeout: 2500 }).toBeGreaterThan(firstX);
    await page.locator(".man").scrollIntoViewIfNeeded();
    await expect.poll(() => layer.getAttribute("data-running")).toBe("false");

    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.reload();
    await expect(layer).toHaveAttribute("data-reduced", "true");
    await expect(layer.locator(".visitor-boat").first()).toBeVisible();
    await expect(layer.locator(".visitor-boat").nth(1)).toBeHidden();
    const reducedTransform = await layer.locator(".visitor-boat").first().getAttribute("transform");
    await page.waitForTimeout(100);
    expect(await layer.locator(".visitor-boat").first().getAttribute("transform")).toBe(reducedTransform);
  });

  test(`retours du titre identiques avec la fonte de repli et General Sans (${locale})`, async ({ page }) => {
    await page.goto(local(home));
    await page.evaluate(() => document.fonts.load('500 42px "General Sans"'));
    const expectedLines = locale === "fr"
      ? ["Votre expertise", "est la matière", "première.", "Nous la mettons", "au travail."]
      : ["Your expertise", "is the starting", "point.", "We put it", "to work."];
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

  test(`le dernier titre reste entier de 320 à 1920px (${locale})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(local(home));
    for (const width of [320, 390, 430, 480, 800, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      const geometry = await page.locator(".fin h2").evaluate(title => {
        const titleBox = title.getBoundingClientRect();
        const words = [...title.querySelectorAll<HTMLElement>(".word")].map(word => word.getBoundingClientRect());
        return {
          scrollWidth: document.documentElement.scrollWidth,
          titleLeft: titleBox.left,
          titleRight: titleBox.right,
          clippedWords: words.filter(word => word.left < titleBox.left - 1 || word.right > titleBox.right + 1).length,
        };
      });
      expect(geometry.scrollWidth, `${width}px sans débordement horizontal`).toBeLessThanOrEqual(width);
      expect(geometry.titleLeft, `${width}px titre dans la fenêtre`).toBeGreaterThanOrEqual(0);
      expect(geometry.titleRight, `${width}px titre dans la fenêtre`).toBeLessThanOrEqual(width);
      expect(geometry.clippedWords, `${width}px sans mot coupé`).toBe(0);
    }
  });

  test(`aucune ligne de titre ne commence par un signe double (${locale})`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(local(home));
    for (const width of [320, 390, 430, 480, 800, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      const lineStarts = await page.locator("#island-title,.ti").evaluateAll(titles => titles.flatMap(title => {
        const characters: { character: string; left: number; top: number }[] = [];
        const walker = document.createTreeWalker(title, NodeFilter.SHOW_TEXT);
        let textNode = walker.nextNode();
        while (textNode) {
          const value = textNode.textContent ?? "";
          [...value].forEach((character, index) => {
            if (/\s/.test(character)) return;
            const range = document.createRange();
            range.setStart(textNode!, index);
            range.setEnd(textNode!, index + character.length);
            const rect = range.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) characters.push({ character, left: rect.left, top: rect.top });
          });
          textNode = walker.nextNode();
        }
        const lines: Array<typeof characters> = [];
        characters.sort((first, second) => first.top - second.top || first.left - second.left).forEach(character => {
          const line = lines.find(candidate => Math.abs(candidate[0].top - character.top) <= 2);
          if (line) line.push(character);
          else lines.push([character]);
        });
        return lines.map(line => line.sort((first, second) => first.left - second.left)[0].character);
      }));
      expect(lineStarts.filter(character => /^[?!:;]$/.test(character)), `${width}px`).toEqual([]);
    }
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

  test(`le calendrier en retard propose le courriel puis accepte linkReady (${locale})`, async ({ page }) => {
    await page.route(/^https:\/\/app\.cal\.com\/paul-larmaraud\/(?:audit|ai-strategy-meeting)\/embed\?.*$/, route => route.fulfill({ contentType: "text/html", body: calendarDocument() }));
    await page.goto(local(home));
    const stage = page.locator("#contact .cal-embed-stage");
    await stage.scrollIntoViewIfNeeded();
    await expect(stage.locator(".cal-loading")).toContainText(locale === "fr" ? "Chargement des créneaux" : "Loading available times");
    await page.waitForTimeout(10_100);
    await expect(stage.locator(".cal-loading")).toContainText(BOOKING_CALL_COPY[locale].article.emailLead);
    await expect(stage.locator(`a[href="mailto:paul.larmaraud@parrit.ai"]`)).toHaveText(BOOKING_COPY[locale].emailOpen);
    const embeddedFrame = page.frames().find(candidate => candidate.url().includes("app.cal.com/"));
    expect(embeddedFrame).toBeDefined();
    await embeddedFrame!.evaluate(() => parent.postMessage({ fullType: "CAL:commission:linkReady", data: {} }, "*"));
    await expect(stage).toHaveAttribute("data-ready", "true");
    await expect(stage.locator(".cal-loading")).toHaveCount(0);
  });

  test(`linkFailed remplace immédiatement le chargement du calendrier (${locale})`, async ({ page }) => {
    await page.route(/^https:\/\/app\.cal\.com\/paul-larmaraud\/(?:audit|ai-strategy-meeting)\/embed\?.*$/, route => route.fulfill({ contentType: "text/html", body: calendarDocument("linkFailed") }));
    await page.goto(local(home));
    const stage = page.locator("#contact .cal-embed-stage");
    await stage.scrollIntoViewIfNeeded();
    await expect(stage.locator(".cal-loading")).toContainText(BOOKING_CALL_COPY[locale].article.emailLead);
    await expect(stage.locator(`a[href="mailto:paul.larmaraud@parrit.ai"]`)).toHaveText(BOOKING_COPY[locale].emailOpen);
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

  for (const [width, height] of [[1280, 720], [1440, 900], [1920, 1080]] as const) test(`noms de l’île dégagés à ${width}×${height} (${locale})`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto(local(home));
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(5000);
    const layer = page.locator("#island-label-layer");
    await expect(layer).toHaveAttribute("data-layout-ready", "desktop");
    await expect(layer.locator(":scope > .nom")).toHaveCount(16);
    expect(await page.locator("#ile").evaluate(node => node.lastElementChild?.id)).toBe("island-label-layer");
    const expectedNames = [copy.NOM_CABINETS[0], copy.NOM_EXPERTS[0], copy.NOM_INTERVENANTS[0], copy.NOM_CHERCHEURS[0], copy.NOM_MARQUE[0], copy.NOM_STUDIOS[0], copy.NOM_CONSULTANTS[0], copy.NOM_INGENIEURS[0], copy.NOM_DEVELOPPEURS[0]];
    const geometry = await page.locator(".hero").evaluate((hero, expected) => {
      const names: readonly string[] = expected;
      type Box = { left: number; right: number; top: number; bottom: number };
      const box = (rect: DOMRect): Box => ({ left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom });
      const overlaps = (first: Box, second: Box, margin = 0) => first.left < second.right + margin && first.right > second.left - margin && first.top < second.bottom + margin && first.bottom > second.top - margin;
      const svg = hero.querySelector<SVGSVGElement>("#ile");
      const action = hero.querySelector<HTMLElement>(".mot .rev-button");
      const legend = hero.querySelector<HTMLElement>(".leg");
      if (!svg || !action || !legend) return { failures: ["structure"], sides: [], gaps: [], centers: [] };
      const svgBounds = box(svg.getBoundingClientRect());
      const heroBounds = box(hero.getBoundingClientRect());
      const actionBounds = box(action.getBoundingClientRect());
      const legendBounds = box(legend.getBoundingClientRect());
      const labels = [...svg.querySelectorAll<SVGGElement>("#island-label-layer > .nom[data-label-kind='islet']")].map(label => {
        const owner = svg.querySelector<SVGGElement>(`.isle[data-label-owner="${label.dataset.labelOwner}"]`);
        const island = owner?.querySelector<SVGGraphicsElement>(".ilot");
        return { label, owner, island, name: label.querySelector("text")?.textContent ?? "?", bounds: box(label.getBoundingClientRect()) };
      }).sort((first, second) => names.indexOf(first.name) - names.indexOf(second.name));
      const islandShapes = [...svg.querySelectorAll<SVGGeometryElement>(".ilot > .lagon,.ilot > .terre")];
      const touchesIsland = (bounds: Box, own: SVGGElement) => {
        const horizontalCount = Math.max(2, Math.ceil((bounds.right - bounds.left) / 4) + 1);
        const verticalCount = Math.max(2, Math.ceil((bounds.bottom - bounds.top) / 4) + 1);
        return Array.from({ length: horizontalCount }, (_, xIndex) => bounds.left + (bounds.right - bounds.left) * xIndex / (horizontalCount - 1)).some(x =>
          Array.from({ length: verticalCount }, (_, yIndex) => bounds.top + (bounds.bottom - bounds.top) * yIndex / (verticalCount - 1)).some(y =>
            islandShapes.some(shape => {
              if (shape.closest(".isle") === own) return false;
              const matrix = shape.getScreenCTM();
              return matrix ? shape.isPointInFill(new DOMPoint(x, y).matrixTransform(matrix.inverse())) : false;
            })));
      };
      const failures: string[] = [];
      const sides: string[] = [];
      const gaps: number[] = [];
      const centers: number[] = [];
      labels.forEach((item, index) => {
        if (!item.owner || !item.island || item.name !== names[index]) {
          failures.push(`pair:${item.name}`);
          return;
        }
        const land = box(item.island.getBoundingClientRect());
        const side = item.label.dataset.labelSide ?? "missing";
        const gap = side === "top" ? land.top - item.bounds.bottom : item.bounds.top - land.bottom;
        const center = Math.abs((land.left + land.right - item.bounds.left - item.bounds.right) / 2);
        sides.push(side); gaps.push(gap); centers.push(center);
        if (overlaps(item.bounds, land)) failures.push(`own-island:${item.name}`);
        if (touchesIsland(item.bounds, item.owner)) failures.push(`island:${item.name}`);
        if (overlaps(item.bounds, actionBounds)) failures.push(`button:${item.name}`);
        if (overlaps(item.bounds, legendBounds)) failures.push(`legend:${item.name}`);
        if (item.bounds.left < svgBounds.left || item.bounds.right > svgBounds.right || item.bounds.top < svgBounds.top || item.bounds.bottom > svgBounds.bottom) failures.push(`map:${item.name}`);
        labels.slice(index + 1).forEach(other => { if (overlaps(item.bounds, other.bounds)) failures.push(`labels:${item.name}/${other.name}`); });
      });
      const top = Math.min(...labels.map(item => item.bounds.top));
      const bottom = Math.max(...labels.map(item => item.bounds.bottom));
      if (top - actionBounds.bottom < 16) failures.push("button-gap");
      if (heroBounds.bottom - bottom < 12) failures.push("bottom-gap");
      return { failures: [...new Set(failures)], sides, gaps, centers };
    }, expectedNames);
    expect(geometry.failures).toEqual([]);
    expect(geometry.sides).toEqual(["top", "top", "top", "top", "top", "bottom", "bottom", "bottom", "bottom"]);
    for (const gap of geometry.gaps) expect(gap).toBeGreaterThanOrEqual(6);
    for (const gap of geometry.gaps) expect(gap).toBeLessThanOrEqual(14);
    for (const center of geometry.centers) expect(center).toBeLessThanOrEqual(24);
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

  test(`aucune phrase longue n'est entièrement blanche à 390px (${locale})`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(local(home));
    const audit = await page.locator("main.island-home").evaluate(root => {
      const resolveColor = (token: string) => {
        const probe = document.createElement("span");
        probe.style.color = `var(${token})`;
        root.append(probe);
        const color = getComputedStyle(probe).color;
        probe.remove();
        return color;
      };
      const forbidden = new Set([resolveColor("--home-white"), resolveColor("--home-off")]);
      const sky = resolveColor("--home-sky");
      const failures: string[] = [];
      for (const node of root.querySelectorAll<HTMLElement>("h1, h2, h3, p")) {
        if (!node.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
        const words = (node.textContent ?? "").trim().split(/\s+/).filter(Boolean);
        if (words.length < 4) continue;
        const colors = new Set<string>();
        const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
        while (walker.nextNode()) {
          const text = walker.currentNode;
          if (!(text.textContent ?? "").trim()) continue;
          const parent = text.parentElement;
          if (parent?.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) colors.add(getComputedStyle(parent).color);
        }
        if (colors.size > 0 && [...colors].every(color => forbidden.has(color))) failures.push(`${node.tagName}.${node.className}: ${words.join(" ")}`);
      }
      const treated = [...root.querySelectorAll<HTMLElement>(".client-static .c0 p, .client-static .c2 p")].map(node => ({ text: node.textContent, color: getComputedStyle(node).color }));
      return { failures, sky, treated };
    });
    expect(audit.failures).toEqual([]);
    expect(audit.treated.map(item => item.text)).toEqual([copy.LAPARRA[0], copy.FOREXPERT[0], copy.SNCF[0]]);
    expect(audit.treated.every(item => item.color === audit.sky)).toBe(true);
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
      const buttonSpacing = await page.locator(".hero .btn").evaluate(node => {
        const style = getComputedStyle(node);
        return [style.paddingLeft, style.paddingRight, style.columnGap];
      });
      expect(buttonSpacing).toEqual(["28px", "28px", "16px"]);
      if (width <= 820) {
        await expect(page.locator(".nav .languages")).toBeHidden();
        await expect(page.locator(".fin .languages")).toBeVisible();
        expect(heroAction.width).toBeLessThanOrEqual((await page.locator(".hero .mot").boundingBox())!.width);
        for (const action of await page.locator("main.island-home a.rev-button").all()) expect((await action.boundingBox())!.width).toBeLessThan(width);
      }
      if (width === 390) {
        const logo = (await page.locator(".nav .wm").boundingBox())!;
        const navigationAction = (await page.locator(".nav .btn").boundingBox())!;
        expect(logo.x + logo.width).toBeLessThanOrEqual(navigationAction.x);
      }
      if (width === 1440) {
        const intrinsic = await page.locator(".hero .btn").evaluate(button => {
          const style = getComputedStyle(button);
          const text = [...button.childNodes].find(node => node.nodeType === Node.TEXT_NODE);
          const range = document.createRange();
          if (text) range.selectNodeContents(text);
          const connector = button.querySelector<SVGElement>(".brand-connector");
          return range.getBoundingClientRect().width + (connector?.getBoundingClientRect().width ?? 0) + Number.parseFloat(style.paddingLeft) + Number.parseFloat(style.paddingRight) + Number.parseFloat(style.columnGap) + Number.parseFloat(style.borderLeftWidth) + Number.parseFloat(style.borderRightWidth);
        });
        expect(Math.abs(heroAction.width - intrinsic)).toBeLessThanOrEqual(1);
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
    expect(await page.locator("#ile path[d]").evaluateAll(nodes => nodes.filter(node => !node.closest(".visitor-arrivals")).length)).toBe(227);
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
