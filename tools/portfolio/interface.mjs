import { publicCodes } from "./config.mjs";

// Mount the common navigation only after the application's own paths have
// been rebased. Inline scripts (including Next data) remain byte-identical.
export function mountNavigation(code, html) {
  if (!publicCodes.includes(code)) throw new Error("Unknown application " + code);
  if (!/<\/head>/i.test(html) || html.includes('src="/app-nav.js"')) return html;
  const icon = "/icons/apps/" + code;
  const head = [
    '<link rel="icon" type="image/svg+xml" sizes="any" href="' + icon + '.svg">',
    '<link rel="apple-touch-icon" sizes="180x180" href="' + icon + '.png">',
    '<link rel="stylesheet" href="/app-surface.css">',
    '<script type="module" src="/app-nav.js" data-application="' + code + '"></script>',
  ];
  if (["eng", "itl", "pol"].includes(code)) {
    const canonical = html.match(/<link rel="canonical" href="(https:\/\/aserdargun\.com\/[a-z]{3}\/[^"]*)"/i)?.[1];
    if (canonical && canonical.startsWith("https://aserdargun.com/" + code + "/")) {
      const root = "https://aserdargun.com/" + code + "/";
      const tail = canonical.slice(root.length).replace(/^tr\//, "");
      for (const lang of ["tr", "en"]) {
        const href = code === "pol" ? root + "?lang=" + lang : root + (lang === "tr" ? "tr/" : "") + tail;
        head.push('<link rel="alternate" hreflang="' + lang + '" href="' + href + '">');
      }
    }
  }
  return html.replace(/<head\b[^>]*>[\s\S]*?<\/head>/i, original =>
    original.replace(/<link\b(?=[^>]*\brel=["'](?:shortcut icon|icon|apple-touch-icon)["'])[^>]*>/gi, "")
      .replace(/<\/head>/i, head.join("\n") + "\n</head>"));
}
