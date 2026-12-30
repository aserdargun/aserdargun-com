import { cpSync, statSync } from "node:fs";
import path from "node:path";
import { publicFiles } from "../public-files.mjs";
import { checkLinks } from "./check-links.mjs";
import { verifyArtifact } from "./artifact.mjs";
import { buildCodes, repository } from "./config.mjs";
import { files, readJson, replaceDirectory, write } from "./files.mjs";
import { entryRedirects, spaCodes } from "./routes.mjs";

export function addAppRoutes(config, code, settings) {
  const headers = {};
  for (const [key, value] of Object.entries(settings.headers)) {
    if (value === config.globalHeaders[key]) continue;
    headers[key] = key === "Content-Security-Policy" ? value.replaceAll("; ", ";") : value;
  }
  for (const [ext, type] of Object.entries(settings.mimeTypes)) {
    config.mimeTypes[ext] ??= type.split(";")[0];
  }

  const base = "/" + code + "/";
  if (spaCodes.includes(code)) {
    for (const locale of ["tr", "en"]) {
      config.routes.push({ route: base + locale + "*", rewrite: base + "index.html", headers });
    }
  }
  const redirect = entryRedirects[base];
  if (redirect) config.routes.push({ route: base, redirect, statusCode: 302 });
  if (Object.keys(headers).length) config.routes.push({ route: base + "*", headers });
}

export function checkBudget({ total, files, configBytes }) {
  if (total >= 250_000_000 || files > 15_000 || configBytes > 20_000) {
    throw new Error(`Static site exceeds deployment budget (${total} bytes, ${files} files, ${configBytes} config bytes)`);
  }
}

export async function compose({ root, revision, commit, runId = "local", codes = buildCodes }) {
  const staging = path.join(root, ".portfolio-build");
  const config = readJson(path.join(root, "staticwebapp.config.json"));
  const portal = await publicFiles(root);
  if (!portal.includes("index.html")) throw new Error("Portal entry point missing");

  return replaceDirectory(path.join(root, ".site-dist"), output => {
    // Start from the same allowlist as the preview server, even on repeat builds.
    for (const name of portal) cpSync(path.join(root, name), path.join(output, name));
    const apps = [];
    for (const code of codes) {
      const source = path.join(staging, "apps", code);
      const marker = verifyArtifact(source, code, revision(code));
      addAppRoutes(config, code, readJson(path.join(staging, "settings", code + ".json")));
      cpSync(source, path.join(output, code), { recursive: true });
      apps.push(marker);
    }

    config.platform = { apiRuntime: "node:22" };
    config.mimeTypes[".blend"] = "application/octet-stream";
    const configText = JSON.stringify(config);
    write(path.join(output, "staticwebapp.config.json"), configText);
    const release = { repository, commit, runId, apps };
    write(path.join(output, "portfolio-release.json"), JSON.stringify(release, null, 2) + "\n");

    const exported = files(output);
    const total = exported.reduce((sum, name) => sum + statSync(path.join(output, name)).size, 0);
    const stats = { files: exported.length, total, configBytes: Buffer.byteLength(configText), apps: apps.length };
    checkBudget(stats);
    return { ...stats, ...checkLinks(output, exported) };
  });
}
