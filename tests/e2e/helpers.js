import { test as base, expect } from "@playwright/test";

/**
 * `app.open({ config, ... })` loads the page with a given instructor
 * config, so edits to the real config.js don't break these tests. Every
 * test also fails on a page error or a request to another host.
 */
export const test = base.extend({
  app: async ({ page, baseURL }, use) => {
    const problems = [];
    page.on("pageerror", e => problems.push(`page error: ${e.message}`));
    page.on("console", m => { if (m.type() === "error") problems.push(`console: ${m.text()}`); });
    page.on("request", r => {
      if (!r.url().startsWith(baseURL) && !r.url().endsWith("/favicon.ico")) problems.push(`request to ${r.url()}`);
    });
    await page.emulateMedia({ reducedMotion: "reduce" });

    await use({
      async open({ config = {}, width = 1280, height = 800 } = {}) {
        await page.setViewportSize({ width, height });
        await page.route(`${baseURL}config.js`, route => route.fulfill({
          contentType: "text/javascript; charset=utf-8",
          body: `export default ${JSON.stringify(config)};`,
        }));
        await page.goto("./");
        await expect(page.locator(".plate-cell:not(.spacer)")).toHaveCount(3);
        // Measure with the real fonts, not the fallbacks shown while loading.
        await page.evaluate(() => document.fonts.ready);
      },
      problem: () => page.evaluate(async () =>
        (await import(new URL("js/state.js", document.baseURI).href)).state.problem),
      async submit(answer) {
        await page.locator("#answerInput").fill(String(answer));
        await page.locator("#submitBtn").click();
      },
    });
    expect(problems).toEqual([]);
  },
});

export { expect };
