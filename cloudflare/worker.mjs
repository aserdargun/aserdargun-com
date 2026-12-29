import { archive } from "./archive.mjs";

const largeFile = "/cpu/physical/rv32im.gds";
const localeApp = /^\/(ctx|evl|hns|lcl|llm|sec)\/(tr|en)(\/|$)/;

async function streamAsset(request, assets) {
  const parts = await Promise.all([0,1].map(i=>assets.fetch(new URL(largeFile+"."+i, request.url))));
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
    if (path === largeFile) return streamAsset(request, env.ASSETS);
    const next = /^\/en(\/|$)/.test(path) ? "/" :
      path === "/ctx/" ? "/ctx/en/pipeline" : path === "/evl/" ? "/evl/en/" : null;
    if (next) {
      url.pathname = next;
      return Response.redirect(url.href, next === "/" ? 301 : 302);
    }
    const route = path.match(localeApp);
    if (route && !/\.[\w]{1,9}$/.test(path)) {
      url.pathname = "/"+route[1]+"/";
      return env.ASSETS.fetch(new Request(url, request));
    }
    return env.ASSETS.fetch(request);
  }
};
