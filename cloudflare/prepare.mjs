// Adapt only the verified static site. Leave its original bytes and hashes intact.
import { cpSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isPublicFile } from "../tools/public-files.mjs";
import { verifyArtifact } from "../tools/portfolio/artifact.mjs";
import { buildCodes, repository } from "../tools/portfolio/config.mjs";
import { files, readJson, replaceDirectory, write } from "../tools/portfolio/files.mjs";
import { largeAsset } from "../tools/portfolio/routes.mjs";

const maxBytes = 25 * 1024 * 1024;

export function cloudflareHeaders(config) {
  const lines = [];
  function rule(route, headers, replace = false) {
    const directives = [];
    for (const [key, value] of Object.entries(headers)) {
      if (replace && Object.hasOwn(config.globalHeaders, key)) {
        if (value === config.globalHeaders[key]) continue;
        directives.push("  ! " + key);
      }
      directives.push("  " + key + ": " + value);
    }
    if (directives.length) lines.push(route, ...directives, "");
  }
  rule("/*", config.globalHeaders);
  for (const { route, headers, rewrite } of config.routes) {
    if (headers && !rewrite) rule(route, headers, true);
  }
  if (lines.some(line => line.length > 2000)) throw new Error("Cloudflare header line too long");
  return lines.join("\n");
}

function copyAsset(source, output, name) {
  const file = path.join(source, name);
  const target = path.join(output, name);
  const size = statSync(file).size;
  if (size <= maxBytes) {
    cpSync(file, target);
    return 1;
  }
  if ("/" + name !== largeAsset || size > maxBytes * 2) throw new Error("Unexpected large asset " + name);
  // The worker reconstructs the original byte stream in the same order.
  const data = readFileSync(file);
  const middle = Math.ceil(size / 2);
  write(target + ".0", data.subarray(0, middle));
  write(target + ".1", data.subarray(middle));
  return 2;
}

export function prepare(root, codes = buildCodes) {
  const source = path.join(root, ".site-dist");
  const output = path.join(root, ".portfolio-build/cloudflare");
  const names = files(source);
  const config = readJson(path.join(source, "staticwebapp.config.json"));
  const published = readJson(path.join(source, "portfolio-release.json"));
  if (published.repository !== repository || !Array.isArray(published.apps)
      || published.apps.map(app => app.code).sort().join(",") !== codes.join(",")) {
    throw new Error("Mismatch in published apps");
  }
  for (const app of published.apps) {
    verifyArtifact(path.join(source, app.code), app.code, app.sha, app);
  }
  const headers = cloudflareHeaders(config);
  return replaceDirectory(output, directory => {
    let count = 0;
    for (const name of names) {
      if (name === "staticwebapp.config.json") continue;
      if (!isPublicFile(name) && name !== "portfolio-release.json" && !codes.includes(name.split("/")[0])) {
        throw new Error("Unexpected public path " + name);
      }
      count += copyAsset(source, directory, name);
    }
    if (count >= 20_000) throw new Error("Cloudflare asset limit exceeded");
    write(path.join(directory, "_headers"), headers);
    return { count, commit: published.commit };
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { count, commit } = prepare(fileURLToPath(new URL("../", import.meta.url)));
  console.log("Prepared", count, "static files for", commit);
}
