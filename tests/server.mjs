// Serves the static export in out/ the way GitHub Pages does:
// exact file, then <path>.html, then 404.html with status 404.
import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import path from "node:path";

const root = path.resolve("out");
const port = Number(process.env.PORT ?? 4173);
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const types = {
  ".css": "text/css",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpg": "image/jpeg",
  ".js": "text/javascript",
  ".json": "application/json",
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".xml": "application/xml",
};

const isFile = (file) => existsSync(file) && statSync(file).isFile();

function resolveFile(url) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(url, "http://localhost").pathname);
  } catch {
    return undefined;
  }
  if (pathname !== basePath && !pathname.startsWith(`${basePath}/`)) {
    return undefined;
  }
  const relative = pathname.slice(basePath.length) || "/";
  const file = path.join(root, relative === "/" ? "index.html" : relative);
  if (!file.startsWith(root + path.sep)) return undefined;
  return [file, `${file}.html`].find(isFile);
}

if (!isFile(path.join(root, "index.html"))) {
  console.error("out/ is missing. Run `npm run build:export` first.");
  process.exit(1);
}

createServer((request, response) => {
  const file = resolveFile(request.url ?? "/");
  const served = file ?? path.join(root, "404.html");
  response.writeHead(file ? 200 : 404, {
    "content-type": types[path.extname(served)] ?? "application/octet-stream",
  });
  createReadStream(served).pipe(response);
}).listen(port, "127.0.0.1", () => {
  console.log(`Serving out/ on http://127.0.0.1:${port}${basePath}/`);
});
