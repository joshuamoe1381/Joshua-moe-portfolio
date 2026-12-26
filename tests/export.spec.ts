import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { brands } from "@/data/brands";
import { btsStills } from "@/data/bts";
import { projects } from "@/data/projects";
import { creativeReel, site } from "@/data/site";

const KB = 1024;
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const inOut = (file: string) => path.join("out", file);
const read = (file: string) => readFileSync(inOut(file), "utf8");
const isFile = (file: string) => existsSync(file) && statSync(file).isFile();
const exported = readdirSync("out", { recursive: true, encoding: "utf8" }).filter(
  (file) => isFile(inOut(file)),
);
const pages = exported.filter((file) => file.endsWith(".html"));

/** The exported HTML file for a site path, as GitHub Pages would pick it. */
const pageFor = (pathname: string) =>
  pathname === "/" || pathname === "" ? "index.html" : `${pathname.slice(1)}.html`;

const attribute = (tag: string, name: string) =>
  new RegExp(`\\b${name}="([^"]*)"`, "i").exec(tag)?.[1];

test("every file named in data/ is exported", () => {
  const files = [
    site.resumePath,
    creativeReel.poster,
    ...brands.map((brand) => brand.logo),
    ...btsStills.map((still) => still.src),
    ...projects.flatMap((p) => [p.thumbnail, p.logo, p.heroImage, ...p.gallery]),
  ];
  expect(files.filter((file) => !isFile(inOut(file)))).toEqual([]);
});

test("internal links and anchors resolve", () => {
  expect(pages.length).toBeGreaterThan(projects.length);
  const broken: string[] = [];
  let checked = 0;

  for (const page of pages) {
    for (const [tag] of read(page).matchAll(/<a\s[^>]*>/g)) {
      const href = attribute(tag, "href") ?? "";
      if (/^(https?:|mailto:|tel:)/.test(href)) continue;
      checked += 1;

      const [target, id] = href.split("#");
      const inBase = target === "" || `${target}/`.startsWith(`${basePath}/`);
      const pathname = target.slice(basePath.length);
      const file = target === "" ? page : pageFor(pathname);
      const isPage = isFile(inOut(file));
      const ok =
        href !== "" &&
        inBase &&
        (isPage || isFile(inOut(pathname))) &&
        (!id || (isPage && read(file).includes(` id="${id}"`)));
      if (!ok) broken.push(`${page}: "${href}"`);
    }
  }

  expect(broken).toEqual([]);
  expect(checked).toBeGreaterThan(pages.length);
});

test("sitemap lists only real pages that do not redirect", () => {
  const urls = [...read("sitemap.xml").matchAll(/<loc>(.*?)<\/loc>/g)].map(
    ([, loc]) => new URL(loc).pathname,
  );
  expect(urls).toHaveLength(projects.length + 1);
  for (const pathname of urls) {
    const file = pageFor(pathname);
    expect(isFile(inOut(file)), pathname).toBe(true);
    expect(read(file), pathname).not.toMatch(/NEXT_REDIRECT|http-equiv="refresh"/);
  }
});

test("only the hero photo is preloaded at high priority, and no logos are", () => {
  const preloads = [...read("index.html").matchAll(/<link\s[^>]*>/g)]
    .map(([tag]) => tag)
    .filter(
      (tag) =>
        attribute(tag, "rel") === "preload" && attribute(tag, "as") === "image",
    );
  const high = preloads.filter((tag) => attribute(tag, "fetchpriority") === "high");
  expect(high.map((tag) => attribute(tag, "href"))).toEqual([
    `${basePath}/media/joshua-hero.webp`,
  ]);
  expect(preloads.filter((tag) => /\/brands\/|\/logo\./.test(tag))).toEqual([]);
  // The hero photo and the first carousel photo.
  expect(preloads.length).toBeLessThanOrEqual(2);
});

test("images stay within their size budgets", () => {
  // Files in public/ are served as they are, so resize photos before adding
  // them. If a total is reached because the site has grown, raise it.
  const budgets = [
    { files: /^media\/bts\//, each: 120 * KB, total: 600 * KB },
    { files: /^projects\/.*\/thumb\./, each: 150 * KB, total: 800 * KB },
    { files: /^projects\/.*\/logo\./, each: 25 * KB, total: 100 * KB },
    { files: /^brands\//, each: 25 * KB, total: 200 * KB },
    { files: /^media\/[^/]+$/, each: 60 * KB, total: 120 * KB },
    { files: /^(media|projects|brands)\//, each: 150 * KB, total: 1600 * KB },
  ];
  for (const { files, each, total } of budgets) {
    const sizes = exported
      .filter((file) => files.test(file))
      .map((file) => ({ file, size: statSync(inOut(file)).size }));
    expect(sizes.length, `${files}`).toBeGreaterThan(0);
    expect(sizes.filter(({ size }) => size > each)).toEqual([]);
    expect(
      sizes.reduce((sum, { size }) => sum + size, 0),
      `total of ${files}`,
    ).toBeLessThanOrEqual(total);
  }
});
