import { readFileSync } from "node:fs";

// lab-core resolves a route against canonicalUrl with new URL(). An absolute
// route like /?scenario=personal would discard the /dcl/ path on the portal.
// Rebase the route allowlist and all its references together, in memory only.
export function portfolioGraph(snapshot) {
  const graph = structuredClone(snapshot);
  const routes = new Map();
  for (const app of graph.applications) {
    const { appId } = app;
    if (!/^[a-z]{3}$/.test(appId)) throw new Error("Invalid learning application");
    const base = "/" + appId;
    const prefix = (path) => {
      if (!/^\/(?!\/)/.test(path)) throw new Error("Invalid learning path " + path);
      return path === base || path.startsWith(base + "/") ? path : base + path;
    };
    app.canonicalUrl = "https://aserdargun.com" + base + "/";
    app.routes = app.routes.map(prefix);
    routes.set(appId, prefix);
  }
  for (const item of [...graph.placements, ...graph.lessons, ...graph.experiments]) {
    if (item.route) item.route = routes.get(item.appId)(item.route);
  }
  return graph;
}

export function portfolioGraphPlugin() {
  return {
    name: "aserdargun-learning-graph",
    enforce: "pre",
    apply: "build",
    load(id) {
      if (process.env.PORTFOLIO_BUILD !== "1" || !id.endsWith("/src/ils/learning-graph.json")) return null;
      return JSON.stringify(portfolioGraph(JSON.parse(readFileSync(id, "utf8"))));
    },
  };
}
