import { test as base, expect, type Page } from "@playwright/test";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Path on the test server, including the base path if the build has one. */
export const url = (path: string) => `${basePath}${path}`;

/**
 * Every test that uses `page` also fails on console errors, uncaught errors,
 * failed requests and requests that leave the test server.
 */
export const test = base.extend<{
  allowedErrors: RegExp[];
  problems: void;
}>({
  allowedErrors: [[], { option: true }],
  problems: [
    async ({ page, baseURL, allowedErrors }, use) => {
      const problems: string[] = [];

      page.on("pageerror", (error) => problems.push(`uncaught: ${error}`));
      page.on("console", (message) => {
        if (message.type() !== "error") return;
        problems.push(`console: ${message.text()} ${message.location().url}`);
      });
      page.on("response", (response) => {
        if (response.status() >= 400) {
          problems.push(`HTTP ${response.status()}: ${response.url()}`);
        }
      });
      page.on("requestfailed", (request) => {
        const reason = request.failure()?.errorText;
        // Leaving a page cancels Next.js link prefetches. That is normal.
        const cancelledPrefetch =
          reason === "net::ERR_ABORTED" && request.url().includes("_rsc=");
        if (!cancelledPrefetch) {
          problems.push(`request failed: ${request.url()} ${reason}`);
        }
      });
      await page.route(
        (target) => target.origin !== baseURL,
        async (route) => {
          problems.push(`external request: ${route.request().url()}`);
          await route.abort();
        },
      );

      await use();

      expect(
        problems.filter((text) => !allowedErrors.some((ok) => ok.test(text))),
        "page problems",
      ).toEqual([]);
    },
    { auto: true },
  ],
});

/** Scrolls to the bottom in steps, so lazy images load and reveals run. */
export async function scrollThrough(page: Page) {
  let position = 0;
  for (;;) {
    const height = await page.evaluate(() => document.body.scrollHeight);
    if (position >= height) break;
    await page.evaluate((top) => window.scrollTo(0, top), position);
    await page.waitForTimeout(120);
    position += 400;
  }
}

export { expect };
