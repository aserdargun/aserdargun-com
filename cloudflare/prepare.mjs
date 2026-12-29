// Adapt only the public artifact. The original build and its digests remain intact.
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { applicationLocaleRoutes } from "../tools/application-links.mjs";
const codes = Object.keys(applicationLocaleRoutes).filter(c => c !== "jpa").sort();

const root = fileURLToPath(new URL("../", import.meta.url));
const source = path.join(root, ".site-dist");
const output = path.join(root, ".portfolio-build/cloudflare");
const read = f => JSON.parse(readFileSync(path.join(source, f), "utf8"));
const config = read("staticwebapp.config.json");
const published = read("portfolio-release.json");
if (published.apps.map(a => a.code).sort().join(",") !== codes.join(",")) throw Error("Mismatch in published apps");
for (const app of published.apps) {
  const bytes = readFileSync(path.join(source, app.code, "index.html"));
  if (createHash("sha256").update(bytes).digest("hex") !== app.indexSha256) throw Error(app.code+" changed after assembly");
}
rmSync(output, {recursive:true, force:true});
mkdirSync(output, {recursive:true});
let count = 0;
for (const name of readdirSync(source, { recursive:true })) {
  const file = path.join(source, name);
  const info = statSync(file);
  if (!info.isFile() || name === "staticwebapp.config.json") continue;
  if (name.split("/").some(part => part.startsWith("."))) throw Error("Hidden source path " + name);
  if (info.size > 25 * 1024 * 1024) {
    if (name !== "cpu/physical/rv32im.gds") throw Error("Unexpected large asset " + name);
    // The original URL serves a stream assembled from these two byte ranges.
    const data = readFileSync(file);
    const middle = Math.ceil(data.length / 2);
    for (const [i, slice] of [data.subarray(0, middle), data.subarray(middle)].entries()) {
      mkdirSync(path.dirname(path.join(output, name)), { recursive:true });
      writeFileSync(path.join(output, name+"."+i), slice);
      count++;
    }
    continue;
  }
  cpSync(file, path.join(output, name));
  count++;
}
const headerLines = [];
function rule(route, headers) {
  if (!Object.keys(headers).length) return;
  headerLines.push(route, ...Object.entries(headers).map(([key, value]) => "  "+key+": "+value), "");
}
rule("/*", config.globalHeaders);
for (const {route, headers, rewrite} of config.routes) {
  if (!headers || rewrite) continue;
  const local = {};
  for (const [key, value] of Object.entries(headers)) {
    if (value === config.globalHeaders[key]) continue;
    if (Object.hasOwn(config.globalHeaders,key)) local["! "+key] = "";
    local[key] = value;
  }
  rule(route, local);
}
const text = headerLines.map(line => line.startsWith("  ! ") ? line.slice(0,-2) : line).join("\n");
if (count >= 20000 || text.split("\n").some(line=>line.length>2000)) throw Error("Cloudflare asset limits exceeded");
writeFileSync(path.join(output, "_headers"), text);
console.log("Prepared", count, "static files for", published.commit);
