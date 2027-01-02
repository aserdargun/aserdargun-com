import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { legacyApplicationCodes as legacyCodes } from "../application-links.mjs";
import { inventory, isPayload, markerName, sha256 } from "./artifact.mjs";
import { mountNavigation } from "./interface.mjs";
import { repository, site } from "./config.mjs";
import { files, readJson, write } from "./files.mjs";

const portable = /\.(?:js|mjs|css|html|svg|txt|xml|webmanifest)$/;
const rootAssets = new Set([
  "assets", "images", "textures", "fonts", "licenses", "art", "models", "examples",
  "renders", "sim", "physical", "programs", "source", "evidence", "schemas", "data", "_next",
]);
const oldDomain = new RegExp(
  "https://(" + legacyCodes.join("|") + ")" + /\.aserdargun\.com(?=[/?#"'\x60\\\s<)]|$)/.source, "g",
);

function moveLinks(text) {
  return text.replace(oldDomain, (match, code, index, body) => {
    const mounted = code === "gex" && body.startsWith("/gex/", index + match.length);
    return mounted ? site : site + "/" + code;
  });
}

// Match only known resources. App routes, JSON pointers, protocol-relative URLs
// and calls to the shared API must keep their original meaning.
function localResources(source, code) {
  const names = readdirSync(source, { withFileTypes: true })
    .filter(entry => (rootAssets.has(entry.name) && !(code === "aia" && entry.name === "models"))
      || (entry.isFile() && entry.name.includes(".") && !entry.name.startsWith(".")))
    .map(entry => entry.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  return new RegExp(/(["'\x60(])\//.source + "(?=(?:" + names.join("|") + ")" + /(?:\/|["'\x60?#)]|$)/.source + ")", "g");
}

function rebaseText(code, name, text, resources) {
  const moved = moveLinks(text);
  if (code === "gex") return moved; // This export already lives at /gex/.
  const prefix = "/" + code + "/";
  let body = moved.replace(resources, "$1" + prefix);
  if (name.endsWith(".html")) {
    body = body.replace(/\b(href|src|action|poster)="\/(?!\/)([^"]*)"/gi, (match, key, value) => {
      if (value === code || value.startsWith(code + "/") || value.startsWith("api/")) return match;
      return key + '="' + prefix + value + '"';
    });
  }
  if (name.endsWith(".js")) {
    // Vite prefixes these relative preload entries at runtime.
    if (code === "gpu" && body.includes("__vite__mapDeps")) {
      body = body.replaceAll('"_next/static/chunks/', '"gpu/_next/static/chunks/');
    }
    if (code === "aos") body = body.replaceAll('"/tr/', '"/aos/tr/').replaceAll('"/en/', '"/aos/en/');
  }
  return body;
}

function addInlineHashes(html, hashes) {
  for (const [, attrs, js] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (js.trim() && !/\bsrc\s*=/i.test(attrs)) hashes.add("'sha256-" + sha256(js, "base64") + "'");
  }
}

function verifyRelease(code, destination, contents) {
  const release = readJson(path.join(destination, "release.json"));
  if (release.repository !== repository || release.directory !== "apps/" + code) {
    throw new Error("Unexpected release source for " + code);
  }
  if (code === "aos" && release.origin !== site + "/aos") throw new Error("Wrong AOS address");
  if (code === "dtr" && release.assets["index.html"] !== contents.hash("index.html")) {
    throw new Error("Wrong DTR entry digest");
  }
}

export function relocate({ code, source, destination, appDirectory, revision }) {
  const payload = files(source).filter(isPayload);
  if (!payload.includes("index.html")) throw new Error(code + " missing entry point");
  const configFile = [source, appDirectory].map(dir => path.join(dir, "staticwebapp.config.json")).find(existsSync);
  const { globalHeaders: headers = {}, mimeTypes = {} } = configFile ? readJson(configFile) : {};
  const policy = headers["Content-Security-Policy"];
  const inline = new Set();
  const nativeLab = ["bld", "prh", "rsi", "dgm", "dlm", "rlv", "tsf", "aud", "lha", "vla"].includes(code);
  const resources = nativeLab ? null : localResources(source, code);
  const contents = inventory(code, revision);

  // DTR covers the rewritten assets in its own release manifest.
  if (code === "dtr" && !payload.includes("release.json")) throw new Error("dtr missing release.json");
  const order = code === "dtr" ? [...payload.filter(name => name !== "release.json"), "release.json"] : payload;
  for (const name of order) {
    let bytes = readFileSync(path.join(source, name));
    if (portable.test(name)) {
      // Native labs construct asset URLs at runtime. Preserve the complete export
      // and reject stale links at their source instead of editing generated code.
      const text = nativeLab ? moveLinks(bytes.toString()) : rebaseText(code, name, bytes.toString(), resources);
      const rewritten = Buffer.from(text);
      if (nativeLab && !rewritten.equals(bytes)) throw new Error("Changed path-native lab asset: " + code + "/" + name);
      if (name.endsWith(".html") && policy?.includes("'sha256-")) addInlineHashes(text, inline);
      bytes = name.endsWith(".html") ? Buffer.from(mountNavigation(code, text)) : rewritten;
    }
    if (code === "dtr" && name === "release.json") {
      const release = JSON.parse(bytes);
      for (const key of Object.keys(release.assets)) release.assets[key] = contents.hash(key);
      bytes = Buffer.from(JSON.stringify(release, null, 2) + "\n");
    }
    contents.add(name, bytes);
    write(path.join(destination, name), bytes);
  }

  if (code === "aos" || code === "dtr") verifyRelease(code, destination, contents);
  if (inline.size) {
    headers["Content-Security-Policy"] = policy.replace(/'sha256-[^']+' */g, "")
      .replace("script-src ", "script-src " + [...inline].join(" ") + " ");
  }
  const marker = contents.marker();
  write(path.join(destination, markerName), JSON.stringify(marker) + "\n");
  return { marker, settings: { headers, mimeTypes } };
}
