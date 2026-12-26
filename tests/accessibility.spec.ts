import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { projects } from "@/data/projects";
import { expect, scrollThrough, test, url } from "./helpers";

const pages = [
  { name: "home", path: "/", allowedErrors: [] },
  {
    name: "project page",
    path: `/work/${projects[0].slug}`,
    allowedErrors: [],
  },
  { name: "404 page", path: "/nothing-here", allowedErrors: [/404.*\/nothing-here$/] },
];

async function expectNoViolations(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(
    violations.map(({ id, help, nodes }) => ({
      id,
      help,
      nodes: nodes.map((node) => `${node.target}: ${node.failureSummary}`),
    })),
  ).toEqual([]);
}

/** Waits until the scroll reveals are done, because axe skips hidden text. */
async function settle(page: Page) {
  await scrollThrough(page);
  await expect
    .poll(() =>
      page.locator("main *").evaluateAll(
        (nodes) =>
          nodes.filter((node) => {
            const { style } = node as HTMLElement;
            return style?.opacity !== "" && Number(style?.opacity) < 1;
          }).length,
      ),
    )
    .toBe(0);
}

for (const { name, path, allowedErrors } of pages) {
  test.describe(name, () => {
    test.use({ allowedErrors });

    test("has no WCAG A/AA violations", async ({ page }) => {
      await page.goto(url(path));
      await settle(page);
      await expectNoViolations(page);
    });

    test("has one h1 and no skipped heading levels", async ({ page }) => {
      await page.goto(url(path));
      const levels = await page
        .locator("h1, h2, h3, h4, h5, h6")
        .evaluateAll((nodes) => nodes.map((node) => Number(node.tagName[1])));
      expect(levels[0]).toBe(1);
      expect(levels.filter((level) => level === 1)).toHaveLength(1);
      levels.slice(1).forEach((level, index) => {
        expect(level, `heading ${index + 2}`).toBeLessThanOrEqual(
          levels[index] + 1,
        );
      });
    });
  });
}

test("every home section has a heading", async ({ page }) => {
  await page.goto(url("/"));
  const sections = page.locator("main section");
  const count = await sections.count();
  expect(count).toBeGreaterThan(4);
  for (let i = 0; i < count; i += 1) {
    await expect(sections.nth(i).locator("h1, h2").first()).toBeAttached();
  }
  await expect(page.locator("#practice h2")).toBeAttached();
});

test("reduced motion shows all content", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(url("/"));
  // Without scrolling: nothing may wait for a reveal.
  const hidden = await page.locator("main *").evaluateAll((nodes) =>
    nodes
      // motion writes a hidden start as 0.001, not 0.
      .filter((node) => Number(getComputedStyle(node).opacity) < 0.02)
      .map((node) => node.textContent),
  );
  expect(hidden).toEqual([]);
  await expect(page.locator(".brand-marquee-track")).toHaveCSS(
    "animation-name",
    "none",
  );
});

test("open menu has no WCAG A/AA violations", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "phone", "the menu is for small screens");
  await page.goto(url("/"));
  await page.getByRole("button", { name: "Menu" }).click();
  await expect(page.getByRole("dialog", { name: "Menu" })).toHaveCSS(
    "opacity",
    "1",
  );
  await page.waitForTimeout(1000);
  await expectNoViolations(page);
});

test("text colours have enough contrast on every background", async ({
  page,
}) => {
  await page.goto(url("/"));
  const colors = await page.evaluate(() => {
    return Object.fromEntries(
      [
        "--ink",
        "--ink-secondary",
        "--ink-muted",
        "--bg",
        "--bg-secondary",
        "--bg-elevated",
      ].map((name) => {
        // Resolve through a real property, so any colour notation works.
        const probe = document.body.appendChild(document.createElement("i"));
        probe.style.color = `var(${name})`;
        const { color } = getComputedStyle(probe);
        probe.remove();
        return [name, color.match(/[\d.]+/g)!.map(Number)];
      }),
    );
  });

  const luminance = (name: string) => {
    const [r, g, b] = colors[name].map((channel) => {
      const value = channel / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };

  for (const text of ["--ink", "--ink-secondary", "--ink-muted"]) {
    for (const background of ["--bg", "--bg-secondary", "--bg-elevated"]) {
      const ratio = (luminance(text) + 0.05) / (luminance(background) + 0.05);
      expect(ratio, `${text} on ${background}`).toBeGreaterThanOrEqual(4.5);
    }
  }
  expect(luminance("--ink-muted")).toBeLessThan(luminance("--ink-secondary"));
});
