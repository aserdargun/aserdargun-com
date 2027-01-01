// Read-only, loopback-only preview of the composed static export.
// No app source, accounts, live storage or deployment credentials are used.
import { createReadStream, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { files } from "./files.mjs";
import { publicCodes } from "./config.mjs";
import { entryRedirects, spaEntry } from "./routes.mjs";

const root = fileURLToPath(new URL("../../.site-dist/", import.meta.url));
const exported = new Set(files(root));
if (!exported.has("portfolio-release.json")) throw new Error("Compose the complete portfolio before previewing");
const config = JSON.parse(readFileSync(path.join(root, "staticwebapp.config.json")));
const types = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript",
  ".css": "text/css", ".json": "application/json", ".txt": "text/plain",
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp",
  ".woff2": "font/woff2", ".woff": "font/woff", ".mp4": "video/mp4", ".glb": "model/gltf-binary",
  ".wasm": "application/wasm", ".ico": "image/x-icon", ".xml": "application/xml", ...config.mimeTypes,
};

createServer((req, res) => {
  if (!["GET", "HEAD"].includes(req.method)) return res.writeHead(405).end();
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
  } catch {
    return res.writeHead(400).end();
  }
  if (pathname === "/api/archive") {
    return res.writeHead(200, { "Content-Type": "application/json" }).end('{"records":[],"preview":true}');
  }
  const redirect = entryRedirects[pathname];
  if (redirect) return res.writeHead(302, { Location: redirect }).end();
  const file = pathname.slice(1);
  const entry = spaEntry(pathname);
  const target = [file, file.replace(/\/?$/, "/index.html").replace(/^\//, ""), file + ".html",
    entry && entry.slice(1) + "index.html"].find(name => exported.has(name));
  if (!target) return res.writeHead(404).end();
  const rule = config.routes.find(item => item.route === "/" + target.split("/")[0] + "/*");
  res.writeHead(200, {
    ...config.globalHeaders, ...rule?.headers, "Cache-Control": "no-store",
    "Content-Type": types[path.extname(target)] ?? "application/octet-stream",
  });
  if (req.method === "HEAD") return res.end();
  // Keep the catalog and map inside this preview. Do not touch canonical
  // metadata, scripts, cross-origin references or the exported app bytes.
  if (target.endsWith(".html") && !publicCodes.includes(target.split("/")[0])) {
    const html = readFileSync(path.join(root, target), "utf8");
    return res.end(html.replace(/(<a\b[^>]*?\bhref=")https:\/\/aserdargun\.com\/(?!\/)/gi, "$1/"));
  }
  const stream = createReadStream(path.join(root, target));
  res.once("close", () => stream.destroy());
  stream.on("error", () => res.destroy()).pipe(res);
}).listen(4191, "127.0.0.1", () => console.log("Portfolio preview at http://127.0.0.1:4191/ (empty local AGR feed)"));
