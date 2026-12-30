import { archive } from "./archive.mjs";
import { entryRedirects, largeAsset, spaEntry } from "../tools/portfolio/routes.mjs";

async function streamAsset(request, assets) {
  const parts = await Promise.all([0,1].map(i=>assets.fetch(new URL(largeAsset+"."+i, request.url))));
  if (parts.some(p=>p.status !== 200)) return new Response("Asset unavailable", {status:502});
  const length = parts.reduce((n,p)=>n+Number(p.headers.get("Content-Length")),0);
  const headers = {
    "Content-Type": "application/octet-stream",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "public, max-age=3600",
  };
  if (length) headers["Content-Length"] = String(length);
  if (request.method === "HEAD") return new Response(null, {headers});
  const stream = length ? new FixedLengthStream(length) : new TransformStream();
  const writer = async () => {
    for (const p of parts) await p.body.pipeTo(stream.writable, {preventClose:true});
    await stream.writable.close();
  };
  writer().catch(error=>stream.writable.abort(error));
  return new Response(stream.readable, {headers});
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    if (path === "/api/archive") return archive(request, env.AZURE_STORAGE_TARGET);
    if (!["GET","HEAD"].includes(request.method)) return new Response("Method not allowed", {status:405});
    if (path === largeAsset) return streamAsset(request, env.ASSETS);
    const next = /^\/en(\/|$)/.test(path) ? "/" :
      entryRedirects[path];
    if (next) {
      url.pathname = next;
      return Response.redirect(url.href, next === "/" ? 301 : 302);
    }
    const entry = spaEntry(path);
    if (entry) {
      url.pathname = entry;
      return env.ASSETS.fetch(new Request(url, request));
    }
    return env.ASSETS.fetch(request);
  }
};
