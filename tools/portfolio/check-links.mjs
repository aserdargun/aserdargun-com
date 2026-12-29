import { readFileSync } from "node:fs";
import path from "node:path";
import { attribute, decodeHtmlReferences, elements, parseActiveHtml } from "../active-html-model.mjs";
import { site } from "./config.mjs";
import { entryRedirects, spaEntry } from "./routes.mjs";

function resolves(pathname, exported) {
  if (pathname === "/api/archive") return true;
  const target = entryRedirects[pathname] ?? pathname;
  const file = decodeURIComponent(target).slice(1);
  if (exported.has(file) || exported.has(file + ".html")) return true;
  const index = file && !file.endsWith("/") ? file + "/index.html" : file + "index.html";
  if (exported.has(index)) return true;
  const entry = spaEntry(target);
  return entry !== null && exported.has(entry.slice(1) + "index.html");
}

// Follow static references in their final, mounted location. No network calls:
// third-party URLs, client-side state and fragments are outside this check.
export function checkLinks(directory, filenames) {
  const exported = new Set(filenames);
  const checked = new Set();
  const missing = new Map();
  let pages = 0;
  let references = 0;
  for (const file of filenames) {
    if (!file.endsWith(".html")) continue;
    pages++;
    const url = new URL(file, site + "/");
    const tree = parseActiveHtml(readFileSync(path.join(directory, file), "utf8"));
    const nodes = elements(tree);
    const base = nodes.find(node => node.tagName === "base" && attribute(node, "href"));
    const origin = base ? new URL(attribute(base, "href"), url) : url;
    for (const node of nodes) {
      for (const key of ["src", "href", "poster"]) {
        const value = attribute(node, key);
        if (!value || value.startsWith("#") || node.tagName === "base") continue;
        const target = new URL(decodeHtmlReferences(value), origin);
        if (target.origin !== site) continue;
        references++;
        if (checked.has(target.pathname)) continue;
        checked.add(target.pathname);
        if (!resolves(target.pathname, exported)) missing.set(target.pathname, file);
      }
    }
  }
  if (missing.size) {
    const sample = [...missing].slice(0, 10).map(([target, file]) => file + " -> " + target);
    throw new Error(`Missing ${missing.size} local link targets:\n${sample.join("\n")}`);
  }
  return { pages, references, targets: checked.size };
}
