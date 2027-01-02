import { applicationLocaleRoutes } from "../application-links.mjs";

export const site = "https://aserdargun.com";
export const repository = "aserdargun/aserdargun-com";
export const publicCodes = Object.freeze(Object.keys(applicationLocaleRoutes).sort());
// The portal copies JPA from its pinned snapshot, independently of apps/jpa.
export const buildCodes = Object.freeze(publicCodes.filter(code => code !== "jpa"));

export function selectCodes(requested, allowed = buildCodes) {
  const codes = requested.length ? requested : allowed;
  for (const code of codes) {
    if (!/^[a-z]{3}$/.test(code) || !allowed.includes(code)) throw new Error("Unknown app " + code);
  }
  if (new Set(codes).size !== codes.length) throw new Error("Duplicate application code");
  return codes;
}

export function buildPlan(code) {
  selectCodes([code]);
  const env = { PORTFOLIO_BUILD: "1" };
  const next = ["aia", "bee", "itl", "swi", "usl"].includes(code);
  if (next) env.NEXT_PUBLIC_PORTFOLIO_BASE = "/" + code;
  if (["hns", "sec", "llm", "gex", "wfm"].includes(code)) env.VITE_PORTFOLIO_BASE = "/" + code + "/";
  if (code === "aos") env.SITE_ORIGIN = site + "/aos";

  return {
    env,
    testBeforeBuild: ["pol", "bld", "prh", "rsi", "dgm", "dlm", "rlv", "tsf", "aud", "lha", "vla"].includes(code),
    output: next || code === "gpu" ? "out" : code === "gex" ? "azure-artifact/gex" : "dist",
    installArgs: ["agr", "adp", "gex", "wml"].includes(code) ? ["--legacy-peer-deps"] : [],
    script: code === "pol" ? null : ["gpu", "usl", "gex"].includes(code) ? "build:azure" : "build",
  };
}
