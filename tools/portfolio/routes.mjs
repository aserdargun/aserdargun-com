// Shared by the Azure config generator and Cloudflare worker. Keep this module
// independent of Node and the build tools so it can run at the edge.
export const spaCodes = Object.freeze(["ctx", "evl", "hns", "lcl", "llm", "sec"]);
export const entryRedirects = Object.freeze({
  "/ctx/": "/ctx/en/pipeline",
  "/evl/": "/evl/en/",
});
export const largeAsset = "/cpu/physical/rv32im.gds";

export function spaEntry(pathname) {
  const [, code, locale] = pathname.split("/", 3);
  if (!spaCodes.includes(code) || !["tr", "en"].includes(locale)) return null;
  if (/\.\w{1,9}$/.test(pathname)) return null;
  return "/" + code + "/";
}
