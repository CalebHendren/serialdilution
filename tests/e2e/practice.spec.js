import { test, expect } from "./helpers.js";

const feedback = "#feedbackContainer";

test("a correct answer shows the solution and moves focus to it", async ({ app, page }) => {
  await app.open();
  const { originalCfuPerMl } = await app.problem();
  await app.submit(originalCfuPerMl.toExponential(3));
  await expect(page.locator(feedback)).toContainText("Correct!");
  await expect(page.locator("#attemptsText")).toHaveText("solved");
  await expect(page.locator("#solutionHead")).toBeFocused();
  // Moving focus can cut off the live region, so the heading repeats it.
  await expect(page.locator("#solutionHead")).toHaveAccessibleDescription(/Correct!/);

  await page.getByRole("button", { name: "Try another" }).click();
  await expect(page.locator("#problem-text")).toBeFocused();
  await expect(page.locator("#attemptsText")).toHaveText("3 of 3 left");
  await expect(page.locator("#answerInput")).toBeEnabled();
});

test("repeats and unreadable input don't use an attempt", async ({ app, page }) => {
  await app.open();
  const wrong = (await app.problem()).originalCfuPerMl * 7;
  const attempts = page.locator("#attemptsText");

  await app.submit("1,5");
  await expect(page.locator(feedback)).toContainText("positive number");
  await expect(attempts).toHaveText("3 of 3 left");

  await app.submit(wrong);
  await expect(attempts).toHaveText("2 of 3 left");
  await app.submit(wrong.toExponential(2));
  await expect(page.locator(feedback)).toContainText("already tried");
  await expect(attempts).toHaveText("2 of 3 left");

  await app.submit(wrong * 3);
  await app.submit(wrong * 9);
  await expect(page.locator(feedback)).toContainText("Out of attempts");
  await expect(page.locator("#solutionHead")).toBeFocused();
});

test("a forgotten plated volume gets its own hint", async ({ app, page }) => {
  await app.open({ config: { volumePool: [{ value: 0.5, weight: 1 }] } });
  await app.submit((await app.problem()).originalCfuPerMl * 0.5);
  await expect(page.locator(feedback)).toContainText("divided by the volume plated");
});

test("the notation toggle updates the feedback and the solution", async ({ app, page }) => {
  await app.open();
  await app.submit((await app.problem()).originalCfuPerMl);
  await page.locator("#sciToggle").click();
  await expect(page.locator(`${feedback} .math`)).toContainText("× 10");
  await expect(page.locator(".solution-answer")).toContainText("× 10");
  await page.locator("#sciToggle").click();
  await expect(page.locator(`${feedback} .math`)).not.toContainText("× 10");
});

test("only the countable plate shows a number, unless configured", async ({ app, page }) => {
  await app.open();
  const counts = page.locator(".plate-info strong");
  const { counts: real, solutionPlateIdx } = await app.problem();
  for (let i = 0; i < 3; i++) {
    const expected = i === solutionPlateIdx ? /^\d+ colonies$/ : real[i] > 300 ? /^TNTC/ : /^TFTC/;
    await expect(counts.nth(i)).toHaveText(expected);
  }
  await app.open({ config: { showExactCounts: true } });
  await expect(counts.filter({ hasText: /^[\d,]+ colon(y|ies)$/ })).toHaveCount(3);
});

test("the calculator takes the keyboard only while focused", async ({ app, page }) => {
  await app.open();
  const display = page.locator(".calc-display");
  await page.locator("#answerInput").focus();
  await page.keyboard.type("12");
  await expect(display).toHaveText("0");

  await page.locator('.calc-key[data-key="5"]').click();
  await page.keyboard.type("*3-1");
  await page.keyboard.press("Enter");
  await expect(display).toHaveText("14");

  // Enter on a focused key presses that key.
  await page.locator('.calc-key[data-key="7"]').focus();
  await page.keyboard.press("Enter");
  await expect(display).toHaveText("7");

  await page.getByRole("button", { name: "Hide calculator" }).first().click();
  await expect(page.locator("#calculatorBtn")).toBeFocused();
});

test("System follows the OS, and a picked theme does not", async ({ app, page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await app.open();
  const html = page.locator("html");
  const select = page.locator("#themeSelect");
  await expect(select).toHaveValue("system");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(html).toHaveAttribute("data-theme", "dark");

  await select.selectOption("hc-light");
  await expect(html).toHaveAttribute("data-theme", "hc-light");
  await page.locator("#modeToggleBtn").click();
  await expect(select).toHaveValue("hc-dark");
  await page.emulateMedia({ colorScheme: "light" });
  await expect(html).toHaveAttribute("data-theme", "hc-dark");

  await select.selectOption("system");
  await expect(html).toHaveAttribute("data-theme", "light");
  await page.reload();
  await expect(select).toHaveValue("system");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(html).toHaveAttribute("data-theme", "dark");
});
