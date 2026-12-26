import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import type { Project } from "@/data/projects";

export function publicFileExists(publicPath?: string): boolean {
  if (!publicPath) return false;
  const relative = publicPath.replace(/^\//, "");
  return existsSync(path.join(process.cwd(), "public", relative));
}

export function resolvePublicSrc(publicPath?: string): string | undefined {
  return publicFileExists(publicPath) ? publicPath : undefined;
}

export type PublicImage = { src: string; width: number; height: number };

/**
 * Resolves a PNG or SVG logo in /public together with its real size, so the
 * browser can reserve the right space before the file has loaded.
 */
export function resolvePublicLogo(publicPath?: string): PublicImage | undefined {
  const src = resolvePublicSrc(publicPath);
  if (!src) return undefined;
  const file = readFileSync(path.join(process.cwd(), "public", src));

  if (src.endsWith(".png")) {
    return { src, width: file.readUInt32BE(16), height: file.readUInt32BE(20) };
  }

  const viewBox = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(file.toString("utf8"));
  if (!viewBox) {
    throw new Error(`${src} must be a PNG, or an SVG with a "0 0 w h" viewBox`);
  }
  return { src, width: Number(viewBox[1]), height: Number(viewBox[2]) };
}

export function resolveProjectMedia(project: Project): Project {
  return {
    ...project,
    thumbnail: resolvePublicSrc(project.thumbnail) ?? "",
    logo: resolvePublicSrc(project.logo) ?? "",
    heroImage: resolvePublicSrc(project.heroImage) ?? "",
    heroVideo: resolvePublicSrc(project.heroVideo),
    gallery: project.gallery.map((item) => resolvePublicSrc(item) ?? ""),
  };
}
