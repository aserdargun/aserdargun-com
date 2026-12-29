export function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

export function label(locale, english, turkish) {
  return locale === "tr" ? turkish : english;
}

export function archiveUrls(week) {
  return {
    en: `https://aserdargun.com/now/archive/${week}/`,
    tr: `https://aserdargun.com/tr/now/archive/${week}/`,
  };
}
