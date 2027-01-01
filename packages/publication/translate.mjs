// Translate published copy, including metadata and accessible names. Source
// text is the key so a changed paragraph cannot retain a stale translation.
export function translateDocument(parser, html, dictionary, { link, prepare }) {
  const tree = parser.parse(html, { scriptingEnabled: false });
  const missing = new Set();
  function translate(value) {
    const key = value.trim().replace(/\s+/g, " ");
    if (!/[a-z]/i.test(key)) return value;
    if (!Object.hasOwn(dictionary, key) || !dictionary[key].trim()) {
      missing.add(key);
      return value;
    }
    return value.replace(value.trim(), () => dictionary[key]);
  }
  function visit(node) {
    if (node.nodeName === "#text") node.value = translate(node.value);
    const attributes = Object.fromEntries((node.attrs ?? []).map(attr => [attr.name, attr.value]));
    if (prepare?.(node, attributes) === false) return false;
    if (node.tagName === "script" || node.tagName === "style") return true;
    const meta = attributes.property ?? attributes.name ?? "";
    for (const attr of node.attrs ?? []) {
      if (node.tagName === "html" && attr.name === "lang") attr.value = "tr";
      if (["title", "aria-label", "alt", "placeholder"].includes(attr.name) ||
          (node.tagName === "meta" && attr.name === "content" && /(^|:)(description|title|alt)$/.test(meta))) {
        attr.value = translate(attr.value);
      }
      if ((attr.name === "href" && ["a", "link"].includes(node.tagName)) ||
          (attr.name === "content" && meta === "og:url")) {
        attr.value = link(attr.value, node.tagName);
      }
      if (meta === "og:locale" && attr.name === "content") attr.value = "tr_TR";
    }
    if (node.childNodes) node.childNodes = node.childNodes.filter(visit);
    return true;
  }
  visit(tree);
  if (missing.size) throw new Error("Missing Turkish text:\n" + [...missing].join("\n"));
  return parser.serialize(tree);
}
