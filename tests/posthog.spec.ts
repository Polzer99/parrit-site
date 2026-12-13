import { readFile } from "node:fs/promises";

import { expect, test } from "./network-deny.setup";

const LOCAL = process.env.QA_BASE_URL ?? "http://127.0.0.1:3210";

type Capture = { name: string; properties: Record<string, unknown> };

declare global {
  interface Window {
    __posthog?: { init: { token: string; options: Record<string, unknown> }[]; captures: Capture[] };
    posthog?: unknown;
  }
}

test("PostHog measures only approved cookieless events on the public host", async ({ page, context }) => {
  const calSdk = await readFile("node_modules/@calcom/embed-core/dist/embed/embed.js", "utf8");
  await context.route("https://eu-assets.i.posthog.com/**", route => route.fulfill({ contentType: "application/javascript", body: `
    (function () {
      var queued = (window.posthog && window.posthog._i) || [];
      window.__posthog = { init: [], captures: [] };
      window.posthog = {
        init: function (token, options) { window.__posthog.init.push({ token: token, options: options }); },
        capture: function (name, properties) { window.__posthog.captures.push({ name: name, properties: properties }); }
      };
      queued.forEach(function (call) { window.posthog.init(call[0], call[1]); });
    }());
  ` }));
  await context.route("https://app.cal.com/embed/embed.js", route => route.fulfill({ contentType: "application/javascript", body: calSdk }));
  await context.route("**/embed?**", route => route.fulfill({ contentType: "text/html", body: `<!doctype html><html><body>
      <main aria-label="Calendrier local">Calendrier de test</main><script>
      const send = (type, data = {}) => parent.postMessage({fullType: 'CAL:commission:' + type, data}, '*');
      send('__iframeReady'); send('__dimensionChanged', {iframeHeight: 570}); send('linkReady');
      </script></body></html>` }));
  await context.route("https://parrit.ai/**", async route => {
    const requested = new URL(route.request().url());
    if (requested.pathname === "/api/interet") {
      await route.fulfill({ contentType: "application/json", body: JSON.stringify({ ok: true }) });
      return;
    }
    const local = new URL(`${requested.pathname}${requested.search}`, LOCAL);
    const response = await fetch(local);
    await route.fulfill({ status: response.status, contentType: response.headers.get("content-type") ?? "text/plain", body: Buffer.from(await response.arrayBuffer()) });
  });

  await page.goto("https://parrit.ai/?source=rdv-nav");
  await expect.poll(() => page.evaluate(() => window.__posthog?.init.length ?? 0)).toBe(1);
  const options = await page.evaluate(() => window.__posthog?.init[0]?.options);
  expect(options).toMatchObject({
    api_host: "https://eu.i.posthog.com", cookieless_mode: "always", person_profiles: "never",
    autocapture: false, disable_session_recording: true, capture_heatmaps: false,
    capture_dead_clicks: false, capture_exceptions: false, capture_performance: false,
    disable_surveys: true, advanced_disable_flags: true, disable_external_dependency_loading: true,
  });

  await page.locator('a[href*="#contact"]').first().click();
  await expect.poll(() => page.evaluate(() => window.__posthog?.captures.some((event: { name: string }) => event.name === "booking_cta_click") ?? false)).toBe(true);
  await page.locator("#quick-email").fill("reader@example.test");
  await page.locator(".quick-capture form button[type=submit]").click();
  await expect.poll(() => page.evaluate(() => window.__posthog?.captures.some((event: { name: string }) => event.name === "form_completed") ?? false)).toBe(true);

  await page.locator(".cal-stage").scrollIntoViewIfNeeded();
  await expect(page.locator(".cal-embed-stage[data-ready]")).toBeAttached();
  await page.evaluate(() => window.postMessage({ fullType: "CAL:commission:bookingSuccessfulV2", data: { uid: "never-read", title: "never-read" } }, "*"));
  await expect.poll(() => page.evaluate(() => window.__posthog?.captures.some((event: { name: string }) => event.name === "meeting_requested") ?? false)).toBe(true);

  const captures = await page.evaluate(() => window.__posthog?.captures ?? []);
  const booking = captures.find(event => event.name === "booking_cta_click");
  const meeting = captures.find(event => event.name === "meeting_requested");
  expect(booking).toBeDefined();
  expect(meeting).toBeDefined();
  expect(booking!.properties).toMatchObject({ source: "rdv-nav", placement_path: "/" });
  expect(meeting!.properties).toMatchObject({ source: "accueil-rendez-vous" });
  expect(captures.filter(event => event.name === "meeting_requested")).toHaveLength(1);
  expect(JSON.stringify(captures)).not.toContain("reader@example.test");
  expect(await page.evaluate(() => Object.keys(localStorage).filter(key => /posthog|ph_/i.test(key)))).toEqual([]);
  expect(await page.evaluate(() => Object.keys(sessionStorage).filter(key => /posthog|ph_/i.test(key)))).toEqual([]);
  expect(await context.cookies()).toEqual([]);
});

test("PostHog stays network-silent on localhost", async ({ page }) => {
  const posthogRequests: string[] = [];
  page.on("request", request => {
    if (/posthog/i.test(request.url())) posthogRequests.push(request.url());
  });
  await page.goto(`${LOCAL}/`);
  await expect(page.locator("body")).toBeVisible();
  expect(await page.evaluate(() => window.posthog)).toBeUndefined();
  expect(posthogRequests).toEqual([]);
});
