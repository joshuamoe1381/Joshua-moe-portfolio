import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.PORT ?? 4173);

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: 2,
  reporter: process.env.CI
    ? [["github"], ["list"], ["html", { open: "never" }]]
    : "list",
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    trace: "retain-on-failure",
    launchOptions: {
      // Set CHROMIUM_PATH to use an installed Chromium instead of Playwright's.
      executablePath: process.env.CHROMIUM_PATH || undefined,
    },
  },
  webServer: {
    command: "node tests/server.mjs",
    url: `http://127.0.0.1:${port}${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/`,
    env: { PORT: String(port) },
    reuseExistingServer: false,
  },
  projects: [
    // Reads the exported files, so it runs once and needs no browser.
    { name: "export", testMatch: "export.spec.ts" },
    {
      name: "desktop",
      testIgnore: "export.spec.ts",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1440, height: 900 },
      },
    },
    {
      name: "phone",
      testIgnore: "export.spec.ts",
      use: { ...devices["Pixel 7"], viewport: { width: 390, height: 844 } },
    },
  ],
});
