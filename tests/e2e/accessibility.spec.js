import AxeBuilder from "@axe-core/playwright";
import { test, expect } from "./helpers.js";

const violations = async (page) => {
  const { violations: found } = await new AxeBuilder({ page }).analyze();
  return found.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(" ")).join(", ")}`);
};

for (const theme of ["light", "hc-light", "dark", "hc-dark"]) {
  test(`no axe violations in ${theme}`, async ({ app, page }) => {
    await app.open();
    await page.locator("#themeSelect").selectOption(theme);
    await page.locator("#equationBtn").click();
    await app.submit("1");
    expect(await violations(page)).toEqual([]);

    await app.submit((await app.problem()).originalCfuPerMl);
    await expect(page.locator("#solutionHead")).toBeVisible();
    expect(await violations(page)).toEqual([]);
  });
}

test("multiplication in the solution is exposed to screen readers", async ({ app, page }) => {
  await app.open();
  await app.submit((await app.problem()).originalCfuPerMl);
  await expect(page.getByRole("row", { name: /^Tube 3/ })).toHaveAccessibleName(/\d+\/\d+ × \d+\/\d+ = \d+\/[\d,]+/);
});
