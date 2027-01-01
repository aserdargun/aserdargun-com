import { readFileSync, writeFileSync, mkdirSync, readdirSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { build } from "esbuild";
import * as parser from "parse5";
import { translateDocument } from "../../../packages/publication/translate.mjs";
import copy from "../lib/tr.json" with { type: "json" };

const base = process.env.NEXT_PUBLIC_PORTFOLIO_BASE || "";
const origin = "https://itl.aserdargun.com";
const output = "out/tr";
const scripts = ["sections", "experiment"];
await build({
  entryPoints: scripts.map((name) => "scripts/tr/" + name + ".tsx"),
  outdir: output,
  bundle: true,
  minify: true,
  format: "esm",
  target: "es2022",
  define: { "process.env.NODE_ENV": '"production"' },
});
function link(href, tag) {
  if (href.startsWith(origin + "/"))
    return origin + "/tr/" + href.slice(origin.length + 1);
  if (tag !== "a") return href;
  if (href.startsWith(base + "/") && !href.startsWith("//"))
    return base + "/tr" + href.slice(base.length);
  if (href === "https://aserdargun.com/") return href + "tr/";
  if (href === "https://aserdargun.com/applications/")
    return "https://aserdargun.com/tr/applications/";
  if (/^https:\/\/(?:pdt|dtr)\.aserdargun\.com\/?$/.test(href))
    return href.replace(/\/?$/, "/?lang=tr");
  return href;
}

// Next's client payload is bound to the English route. Export the translated
// publication as static HTML, with just navigation and the shared demo island.
const pages = readdirSync("out", { recursive: true }).filter(
  (file) =>
    file.endsWith("index.html") &&
    !file.startsWith("_") &&
    !file.startsWith("tr/"),
);
for (const path of pages) {
  const html = translateDocument(
    parser,
    readFileSync(join("out", path), "utf8"),
    copy,
    {
      link,
      prepare(node, attrs) {
        return (
          node.tagName !== "script" &&
          !(node.tagName === "link" && attrs.as === "script")
        );
      },
    },
  );
  const file = join(output, path);
  const assets = scripts
    .filter(
      (name) =>
        name === "sections" || path === "experiment-fabric/demo/index.html",
    )
    .map(
      (name) => `<script type="module" src="${base}/tr/${name}.js"></script>`,
    )
    .join("");
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, html.replace("</head>", assets + "</head>"));
}
console.log(
  "Turkish publication:",
  pages.length,
  "documents under",
  relative(".", output),
);
