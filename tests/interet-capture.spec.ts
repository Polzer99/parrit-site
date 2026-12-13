import { readFile } from "node:fs/promises";
import { CAL_LINK_COMMISSION, CAL_LINK_COMMISSION_EN } from "../site.config";
import { test, expect } from "./network-deny.setup";

const BASE = process.env.QA_BASE_URL ?? "http://127.0.0.1:3210";
test.use({ serviceWorkers: "block" });

test.beforeEach(async ({ page }) => {
  await page.setExtraHTTPHeaders({ "Accept-Language": "en" });
  // Use the real installed SDK with a local iframe, as in the booking tests.
  const sdk = await readFile("node_modules/@calcom/embed-core/dist/embed/embed.js", "utf8");
  await page.route("**/embed/embed.js", route => {
    expect(new URL(route.request().url()).hostname).toBe("app.cal.com");
    return route.fulfill({ contentType: "application/javascript", body: sdk });
  });
  await page.route("**/embed?**", route => {
    const url = new URL(route.request().url());
    expect(url.hostname).toBe("app.cal.com");
    expect([`/${CAL_LINK_COMMISSION}/embed`, `/${CAL_LINK_COMMISSION_EN}/embed`]).toContain(url.pathname);
    return route.fulfill({ contentType: "text/html", body: '<!doctype html><html><body>Local calendar<script>parent.postMessage({fullType:"CAL:commission:__iframeReady",data:{}},"*");parent.postMessage({fullType:"CAL:commission:linkReady",data:{}},"*");</script></body></html>' });
  });
  // Fail closed on every API path, including a future form endpoint change.
  await page.route("**/api/**", async route => {
    await route.abort("blockedbyclient");
    throw new Error(`Unexpected API request: ${new URL(route.request().url()).pathname}`);
  });
});

for (const locale of ["fr", "en"] as const) {
  for (const outcome of ["502", "aborted", "200-false", "200"] as const) {
    test(`email capture ${locale}: ${outcome}, confirmation and manual retry`, async ({ page }) => {
      const requests: Record<string, unknown>[] = [];
      let replySuccess = outcome === "200";
      await page.route("**/api/interet", async route => {
        expect(route.request().method()).toBe("POST");
        requests.push(route.request().postDataJSON() as Record<string, unknown>);
        if (replySuccess) {
          await route.fulfill({ status: 200, json: { ok: true, submissionId: requests.at(-1)?.submissionId, sketchUrl: "/sketch/legacy" } });
        } else if (outcome === "aborted") {
          await route.abort("failed");
        } else {
          await route.fulfill({ status: outcome === "502" ? 502 : 200,
            json: { ok: false, error: "enregistrement impossible", detail: "private database message" } });
        }
      });
      const url = new URL(locale === "fr" ? "/fr" : "/", BASE);
      expect(["localhost", "127.0.0.1"]).toContain(url.hostname);
      await page.goto(url.href);
      const capture = page.locator("#contact .quick-capture");
      const email = capture.locator('input[type="email"]');
      const button = capture.getByRole("button");
      const trap = capture.locator('[name="confirmation_ref"]');
      await expect(trap).toHaveAttribute("tabindex", "-1");
      await expect(trap).toHaveAttribute("autocomplete", "off");
      await expect(trap).toHaveAttribute("aria-hidden", "true");
      await expect(trap).toHaveClass("sr-only");
      // A filled trap is sent as evidence; it never suppresses a submission.
      await trap.evaluate((element: HTMLInputElement) => { element.value = "fixture-ref"; });
      await email.fill("essai+test@exemple.fr");
      await button.click();
      if (!replySuccess) {
        const alert = capture.getByRole("alert");
        await expect(alert).toHaveText(locale === "fr"
          ? "L'envoi a échoué. Écrivez-nous directement : paul.larmaraud@parrit.ai"
          : "Sending failed. Write to us instead: paul.larmaraud@parrit.ai");
        await expect(alert.getByRole("link")).toHaveAttribute("href", "mailto:paul.larmaraud@parrit.ai");
        await expect(capture).not.toContainText(/Bien reçu|Registered|private database/);
        await expect(capture).not.toHaveAttribute("data-state", "done");
        await expect(email).toHaveValue("essai+test@exemple.fr");
        await expect(button).toBeEnabled();
        expect(requests).toHaveLength(1);
        replySuccess = true;
        await button.click();
      }
      await expect(capture).toHaveAttribute("data-state", "done");
      await expect(capture).toContainText(locale === "fr" ? "Bien reçu." : "Registered");
      await expect(capture.locator('a[href*="/sketch/"]')).toHaveCount(0);
      await expect(capture).not.toContainText(/Voir l'esquisse|See the sketch/);
      expect(requests).toHaveLength(outcome === "200" ? 1 : 2);
      expect(requests[0]).toMatchObject({ email: "essai+test@exemple.fr", lang: locale, confirmationRef: "fixture-ref" });
      if (requests.length === 2) expect(requests[1].submissionId).toBe(requests[0].submissionId);
    });
  }
}
