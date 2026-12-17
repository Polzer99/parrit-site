import { test, expect } from "./network-deny.setup";

const BASE = process.env.QA_BASE_URL ?? "http://127.0.0.1:3210";
const local = (path: string) => {
  const url = new URL(path, BASE);
  expect(["localhost", "127.0.0.1"]).toContain(url.hostname);
  return url.href;
};

test("les anciennes routes redirigent en un seul 308 avec toute l’attribution", async ({ request }) => {
  const cases = [
    ["/consulting-transformation", "/journal/themes/conseil-transformation"],
    ["/fr/consulting-transformation", "/fr/journal/themes/conseil-transformation"],
    ["/manufacture", "/#path"],
    ["/fr/manufacture", "/fr#parcours"],
    ["/commission", "/#contact"],
    ["/fr/commission", "/fr#contact"],
  ] as const;
  for (const [source, destination] of cases) {
    const response = await request.get(local(`${source}?source=qa&utm_source=test&utm_campaign=a%20b&utm_custom=one&utm_custom=two`), { maxRedirects: 0 });
    expect(response.status(), source).toBe(308);
    const location = new URL(response.headers().location, BASE);
    const expected = new URL(destination, BASE);
    expect(location.pathname).toBe(expected.pathname);
    expect(location.hash).toBe(expected.hash);
    expect(location.searchParams.get("source")).toBe("qa");
    expect(location.searchParams.get("utm_source")).toBe("test");
    expect(location.searchParams.get("utm_campaign")).toBe("a b");
    expect(location.searchParams.getAll("utm_custom")).toEqual(["one", "two"]);
    const final = await request.get(local(`${location.pathname}${location.search}`), { maxRedirects: 0, headers: { "accept-language": "en" } });
    expect(final.status(), `${source}: cible`).toBe(200);
  }
});

test("chaque URL du sitemap répond directement 200", async ({ request }) => {
  const sitemap = await request.get(local("/sitemap.xml"), { maxRedirects: 0 });
  expect(sitemap.status()).toBe(200);
  const paths = [...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => new URL(match[1]).pathname);
  expect(paths.length).toBeGreaterThan(0);
  for (const path of paths) {
    const response = await request.get(local(path), { maxRedirects: 0, headers: { "accept-language": "en" } });
    expect(response.status(), path).toBe(200);
  }
});

test("les mentions légales et la 404 restent lisibles sans JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  for (const path of ["/legal", "/fr/legal"]) {
    expect((await page.goto(local(path)))?.status()).toBe(200);
    await expect(page.locator("main")).toContainText("Cloudflare");
  }
  expect((await page.goto(local("/page-unique-missing")))?.status()).toBe(404);
  await expect(page.locator("h1")).toHaveCount(1);
  await expect(page.locator("footer")).toBeVisible();
  await context.close();
});

test.describe("auto-test du refus réseau", () => {
  test.use({ expectBlockedRequest: true });
  test("une requête externe non simulée est bloquée", async ({ page, blockedRequests }) => {
    await page.goto(local("/journal"));
    await page.evaluate(async () => { try { await fetch("https://network-deny.invalid/test"); } catch { /* attendu */ } });
    expect(blockedRequests).toEqual(["https://network-deny.invalid/test"]);
  });
});
