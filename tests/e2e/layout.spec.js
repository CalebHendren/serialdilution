import { test, expect } from "./helpers.js";

// The longest labels the default volumes can produce.
const widest = {
  cleanLogProbability: 1,
  unitPool: [{ value: "µL", weight: 1 }],
  stepVolumes: { "µL": { "1/10": [[1000, 9000]], "1/100": [[100, 9900]] } },
};

for (const showCalculatorOnDesktop of [true, false]) {
  for (const width of [320, 375, 480, 600, 720, 721, 768, 820, 900, 960, 1024, 1100, 1280]) {
    test(`labels fit at ${width}px, calculator ${showCalculatorOnDesktop ? "open" : "closed"}`, async ({ app, page }) => {
      await app.open({ config: { ...widest, showCalculatorOnDesktop }, width });
      const found = await page.evaluate(() => {
        const out = [];
        const card = document.querySelector(".card").getBoundingClientRect();
        for (const selector of [".diluent", ".dilution-factor", ".plate-info", ".tube-name"]) {
          const boxes = [...document.querySelectorAll(selector)].map(el => {
            // The element's box plus its visible text, which can stick out.
            const rects = [el.getBoundingClientRect()];
            const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
            while (walker.nextNode()) {
              if (!walker.currentNode.data.trim() || walker.currentNode.parentElement.closest(".visually-hidden")) continue;
              const range = document.createRange();
              range.selectNodeContents(walker.currentNode);
              rects.push(...range.getClientRects());
            }
            return { left: Math.min(...rects.map(r => r.left)), right: Math.max(...rects.map(r => r.right)) };
          });
          boxes.forEach((b, i) => {
            if (b.left < card.left || b.right > card.right) out.push(`${selector} ${i} leaves the card`);
            if (i && b.left < boxes[i - 1].right) out.push(`${selector} ${i} overlaps the one before`);
          });
        }
        return out;
      });
      expect(found).toEqual([]);
    });
  }
}

test("every calculator key is on screen in a short window", async ({ app, page }) => {
  await app.open({ width: 900, height: 480 });
  await expect(page.locator('.calc-key[data-key="="]')).toBeInViewport({ ratio: 1 });
  await app.open({ width: 900, height: 320 });
  await page.locator('.calc-key[data-key="="]').scrollIntoViewIfNeeded();
  await expect(page.locator('.calc-key[data-key="="]')).toBeInViewport({ ratio: 1 });
});

test("controls are at least 44px tall", async ({ app, page }) => {
  await app.open();
  const small = await page.locator("button, select, .toggle").evaluateAll(els =>
    els.filter(el => el.getBoundingClientRect().height < 44).map(el => el.id || el.className));
  expect(small).toEqual([]);
});
