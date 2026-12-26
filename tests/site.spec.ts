import type { Page } from "@playwright/test";
import { brands } from "@/data/brands";
import { btsStills } from "@/data/bts";
import { getFeaturedProjects, projects } from "@/data/projects";
import { site } from "@/data/site";
import { expect, scrollThrough, test, url } from "./helpers";

const projectPath = `/work/${projects[0].slug}`;

/** Loaded state of every image inside `selector`. */
const images = (page: Page, selector: string) =>
  page.locator(`${selector} img`).evaluateAll((nodes) =>
    nodes.map((node) => {
      const img = node as HTMLImageElement;
      return {
        src: img.currentSrc || img.src,
        loaded: img.complete && img.naturalWidth > 0,
      };
    }),
  );

async function expectAllLoaded(page: Page, selector: string, count: number) {
  await expect
    .poll(async () => (await images(page, selector)).filter((i) => !i.loaded))
    .toEqual([]);
  expect(await images(page, selector)).toHaveLength(count);
}

test.describe("home", () => {
  test("shows every image", async ({ page }) => {
    await page.goto(url("/"));
    await expect(page).toHaveTitle(/Joshua Moe/);
    await scrollThrough(page);

    const tiles = getFeaturedProjects().length;
    await expectAllLoaded(page, "#reel", 1);
    await expectAllLoaded(page, "#selected-work", tiles * 2);
    await expectAllLoaded(page, "#about", 1);
    await expectAllLoaded(page, ".brand-marquee", brands.length * 2);

    // Slides further along load when the carousel reaches them.
    const slides = page.locator("[data-slide]");
    await expect(slides).toHaveCount(btsStills.length * 2);
    await page.evaluate(() => window.scrollTo(0, 0));
    for (let i = 0; i < btsStills.length; i += 1) {
      await slides.nth(i).evaluate((slide) => {
        slide.parentElement!.scrollTo({
          left: (slide as HTMLElement).offsetLeft,
          behavior: "instant",
        });
      });
      await expect(slides.nth(i).locator("img")).toHaveJSProperty(
        "complete",
        true,
      );
      await expect(slides.nth(i).locator("img")).not.toHaveJSProperty(
        "naturalWidth",
        0,
      );
    }
  });

  test("marquee logos are all loaded and the two halves match", async ({
    page,
  }) => {
    // No scrolling here: a logo must not be blank when it moves into view.
    await page.goto(url("/"));
    await expectAllLoaded(page, ".brand-marquee", brands.length * 2);

    const [first, second] = await page
      .locator(".brand-marquee-track > ul")
      .evaluateAll((rows) => rows.map((r) => r.getBoundingClientRect().width));
    expect(Math.abs(first - second)).toBeLessThan(1);
    expect(first).toBeGreaterThan(page.viewportSize()!.width);

    const wrongSize = await page
      .locator(".brand-marquee img")
      .evaluateAll((nodes) =>
        (nodes as HTMLImageElement[])
          .filter(
            (img) =>
              img.getAttribute("width") !== String(img.naturalWidth) ||
              img.getAttribute("height") !== String(img.naturalHeight),
          )
          .map((img) => img.src),
      );
    expect(wrongSize).toEqual([]);
  });

  /** Index of the still at the left edge, ignoring the looped copies. */
  const currentStill = (page: Page) =>
    page.locator(".bts-scroller").evaluate((scroller) => {
      const slides = [
        ...scroller.querySelectorAll<HTMLElement>("[data-slide]"),
      ];
      const distance = (el: HTMLElement) =>
        Math.abs(el.offsetLeft - scroller.scrollLeft);
      const nearest = slides.reduce((a, b) =>
        distance(b) < distance(a) ? b : a,
      );
      // Halfway through a scroll there is no current still yet.
      if (distance(nearest) > 12) return -1;
      return slides.indexOf(nearest) % (slides.length / 2);
    });

  test("carousel buttons go forward and back", async ({ page }) => {
    await page.goto(url("/"));
    // The pointer over the carousel pauses the automatic advance.
    await page.locator(".bts-scroller").hover();
    const next = page.getByRole("button", { name: "Next still" });
    const previous = page.getByRole("button", { name: "Previous still" });

    await expect.poll(() => currentStill(page)).toBe(0);
    await next.click();
    await expect.poll(() => currentStill(page)).toBe(1);
    await previous.click();
    await expect.poll(() => currentStill(page)).toBe(0);
    await previous.click();
    await expect.poll(() => currentStill(page)).toBe(btsStills.length - 1);

    // A full round visits every still once and wraps around.
    for (let i = 0; i < btsStills.length; i += 1) {
      await next.click();
      await expect.poll(() => currentStill(page)).toBe(i);
    }
  });

  test("carousel advances by itself", async ({ page }) => {
    await page.goto(url("/"));
    await expect
      .poll(() => currentStill(page), { timeout: 10_000 })
      .toBeGreaterThan(0);
  });

  test("navigation reaches the work section", async ({ page }, testInfo) => {
    await page.goto(url("/"));
    if (testInfo.project.name === "phone") {
      await page.getByRole("button", { name: "Menu" }).click();
      const menu = page.getByRole("dialog", { name: "Menu" });
      await menu.getByRole("link", { name: "Work" }).click();
      await expect(menu).toBeHidden();
    } else {
      await page
        .getByRole("navigation", { name: "Primary" })
        .getByRole("link", { name: "Work" })
        .click();
    }
    await expect(page).toHaveURL(/#selected-work$/);
    await expect(
      page.getByRole("heading", { name: "Selected work" }),
    ).toBeInViewport();
  });
});

test("project page loads", async ({ page }) => {
  await page.goto(url(projectPath));
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    projects[0].title,
  );
  await scrollThrough(page);
  await expectAllLoaded(page, "main", 1);
});

for (const [from, id] of [
  ["/about", "about"],
  ["/work", "selected-work"],
]) {
  test(`${from} redirects to the ${id} section`, async ({ page }) => {
    await page.goto(url(from));
    await expect(page).toHaveURL(new RegExp(`/#${id}$`));
    await expect(page.locator(`#${id}`)).toBeInViewport();
  });
}

test.describe("unknown address", () => {
  test.use({ allowedErrors: [/404.*\/does-not-exist$/] });

  test("shows the 404 page", async ({ page }) => {
    const response = await page.goto(url("/does-not-exist"));
    expect(response?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { name: "Page not found" }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Back home" }).click();
    await expect(page.locator("#selected-work")).toBeAttached();
  });
});

test("resume PDF is served", async ({ page, request }) => {
  await page.goto(url("/"));
  const link = page
    .getByRole("navigation", { name: "Footer" })
    .getByRole("link", { name: "Resume" });
  await expect(link).toHaveAttribute("href", url(site.resumePath));

  const response = await request.get(url(site.resumePath));
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toBe("application/pdf");
  expect((await response.body()).subarray(0, 5).toString()).toBe("%PDF-");
});

test.describe("without JavaScript", () => {
  // Chromium reports the scripts it was told not to run as blocked.
  test.use({ javaScriptEnabled: false, allowedErrors: [/\.js csp$/] });

  test("name, photo and hero text are visible", async ({ page }) => {
    await page.goto(url("/"));
    const hero = page.locator("main section").first();

    for (const part of [
      hero.getByRole("heading", { level: 1, name: "Joshua Moe" }),
      hero.getByRole("img", { name: /director's chair/ }),
      hero.getByText(site.jobTitle, { exact: true }),
      hero.getByText(site.location.label),
      hero.getByText(site.disciplines),
      hero.getByText(site.availability),
    ]) {
      await expect(part).toBeVisible();
      // toBeVisible() accepts opacity 0 and ignores hidden children, so check
      // the part and everything inside it, including inherited opacity.
      const hidden = await part.evaluate((element) =>
        [element, ...element.querySelectorAll("*")]
          .filter((node) => {
            let opacity = 1;
            for (let el: Element | null = node; el; el = el.parentElement) {
              opacity *= Number(getComputedStyle(el).opacity);
            }
            return (
              opacity < 1 || !node.checkVisibility({ visibilityProperty: true })
            );
          })
          .map((node) => node.outerHTML),
      );
      expect(hidden).toEqual([]);
    }
    await expect(
      hero.getByRole("img", { name: /director's chair/ }),
    ).not.toHaveJSProperty("naturalWidth", 0);
  });
});
