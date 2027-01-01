import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    ...devices["Desktop Chrome"],
    baseURL: "http://127.0.0.1:4173/serialdilution/",
    trace: "on-first-retry",
  },
  webServer: {
    command: "npm run stage && node tests/server.mjs",
    url: "http://127.0.0.1:4173/serialdilution/",
    reuseExistingServer: false,
  },
});
