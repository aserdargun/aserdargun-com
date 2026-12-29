// Generate the only files served by each retired application hostname.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { applicationLocaleRoutes } from "./application-links.mjs";

const [code, output] = process.argv.slice(2);
if (!Object.hasOwn(applicationLocaleRoutes,code) || code === "jpa" || !output) throw Error("Invalid legacy hostname");
const home = "https://aserdargun.com/" + code + "/";
const routes = [{ route:"/", redirect:home, statusCode:302 }];
const page = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${code.toUpperCase()} · aserdargun.com</title><link rel="canonical" href="${home}">
<script>
const target = new URL("${home}");
const path = location.pathname;
target.pathname = "${code}"==="gex" && (path==="/gex" || path.startsWith("/gex/")) ? path : "/${code}"+path;
target.search=location.search;
target.hash=location.hash;
location.replace(target.href);
</script><noscript><meta http-equiv="refresh" content="0;url=${home}"></noscript>
</head><body><a href="${home}">Open ${code.toUpperCase()} at aserdargun.com</a></body></html>`;
mkdirSync(output,{recursive:true});
writeFileSync(join(output,"index.html"),page);
writeFileSync(join(output,"staticwebapp.config.json"),JSON.stringify({
  routes,navigationFallback:{rewrite:"/index.html"},
  globalHeaders:{"Cache-Control":"no-cache","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"}
}));
