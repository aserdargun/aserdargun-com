// Build a tiny redirect document so bookmarked searches and fragments survive.
// Azure's static redirect destination does not preserve incoming query parameters.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { applicationLocaleRoutes } from "./application-links.mjs";

const [code, output] = process.argv.slice(2);
if (!Object.hasOwn(applicationLocaleRoutes,code) || code === "jpa" || !output) throw Error("Invalid legacy hostname");
const home = "https://aserdargun.com/" + code + "/";
const script = `const target = new URL("${home}");
const path = location.pathname.replace(/\\/index\\.html$/, "/");
target.pathname = "${code}"==="gex" && (path==="/gex" || path.startsWith("/gex/")) ? path : "/${code}"+path;
target.search=location.search;
target.hash=location.hash;
location.replace(target.href);`;
const csp = "default-src 'none'; base-uri 'none'; frame-ancestors 'none'; script-src 'sha256-"+createHash("sha256").update(script).digest("base64")+"'";
const page = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${code.toUpperCase()} · aserdargun.com</title><link rel="canonical" href="${home}">
<script>${script}</script><noscript><meta http-equiv="refresh" content="0;url=${home}"></noscript>
</head><body><a href="${home}">Open ${code.toUpperCase()} at aserdargun.com</a></body></html>`;
mkdirSync(output,{recursive:true});
writeFileSync(join(output,"index.html"),page);
writeFileSync(join(output,"staticwebapp.config.json"),JSON.stringify({
  navigationFallback:{rewrite:"/index.html"},
  globalHeaders:{"Cache-Control":"no-store","Content-Security-Policy":csp,"X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"}
}));
