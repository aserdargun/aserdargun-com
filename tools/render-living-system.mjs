import { applicationUrl } from "./application-links.mjs";
import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  assertValidLivingSystemData,
  getFreshnessState,
  loadLivingSystemData,
  summarizeApplications,
} from "./living-system-data.mjs";
import { buildPortfolioRegistry } from "./portfolio-registry.mjs";
import { applicationHierarchy, applicationParents, applicationOwnership } from "./application-hierarchy.mjs";
import { renderLearningDiagram } from "./learning-diagram.mjs";
import { systemFocusApplications } from "./system-focus.mjs";
import { arrow, renderSystemFocus, renderSelectedWork, renderFieldStory } from "./profile.mjs";
import { escapeHtml, label } from "./site-markup.mjs";
import { assertJourneyStages, readArchiveLinks, validatePublicMemoryDocument } from "./document-checks.mjs";

// Preserve the renderer's public API for archive tools and consumers.
export { readArchiveLinks, validateNowArchivePair, validatePublicMemoryDocument } from "./document-checks.mjs";

const GENERATED_BLOCKS = new Set([
  "site-header",
  "living-system",
  "primary-navigation",
  "application-map",
  "system-focus",
  "selected-work",
  "field-story",
  "learning-diagram",
  "swarm-labs",
  "practice-labs",
  "gpu-practice",
  "usl-practice",
  "llm-practice",
  "hns-practice",
  "deployment-lab",
  "now-content",
  "public-memory",
  "journey-evidence",
]);

const REQUIRED_PAGE_BLOCKS = {
  home: ["system-focus"],
  journey: [],
  about: ["journey-evidence"],
  applications: ["application-map"],
  now: ["now-content"],
  memory: ["public-memory"],
};

const SITE_DOCUMENTS = [
  { relativePath: "journey/index.html", page: "journey", locale: "en" },
  { relativePath: "tr/journey/index.html", page: "journey", locale: "tr" },
  { relativePath: "index.html", page: "home", locale: "en" },
  { relativePath: "tr/index.html", page: "home", locale: "tr" },
  { relativePath: "about/index.html", page: "about", locale: "en" },
  { relativePath: "tr/about/index.html", page: "about", locale: "tr" },
  { relativePath: "applications/index.html", page: "applications", locale: "en" },
  { relativePath: "tr/applications/index.html", page: "applications", locale: "tr" },
  { relativePath: "now/index.html", page: "now", locale: "en" },
  { relativePath: "tr/now/index.html", page: "now", locale: "tr" },
  { relativePath: "memory/index.html", page: "memory", locale: "en" },
  { relativePath: "tr/memory/index.html", page: "memory", locale: "tr" },
];

const PUBLIC_HTML_FORBIDDEN_FIELDS = [
  "ownerPrompt",
  "privateNote",
  "privateContent",
  "driveFileId",
  "oauthToken",
  "accessToken",
  "refreshToken",
  "clientSecret",
];

export function scanPublicHtmlPrivacy({ relativePath, html }) {
  const diagnostics = [];
  for (const field of PUBLIC_HTML_FORBIDDEN_FIELDS) {
    const pattern = field.replace(/[A-Z]/g, (character) => `[\\s_-]*${character.toLowerCase()}`);
    if (new RegExp(pattern, "i").test(html)) {
      diagnostics.push(`file=${relativePath} forbidden=${field}`);
    }
  }
  if (/visibility["']?[\s_-]*[=:]\s*["']?(?:owner[\s_-]*only|unlisted)\b/i.test(html)) {
    diagnostics.push(`file=${relativePath} forbidden=visibility`);
  }
  return diagnostics;
}

export async function scanPublicHtmlFiles(rootDir) {
  const diagnostics = [];
  const visit = async (directory) => {
    const entries = (await readdir(directory, { withFileTypes: true }))
      .sort((left, right) => left.name.localeCompare(right.name));
    for (const entry of entries) {
      if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
      const absolutePath = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        await visit(absolutePath);
      } else if (entry.isFile() && entry.name.endsWith(".html")) {
        const relativePath = path.relative(rootDir, absolutePath).split(path.sep).join("/");
        diagnostics.push(...scanPublicHtmlPrivacy({
          relativePath,
          html: await readFile(absolutePath, "utf8"),
        }));
      }
    }
  };
  await visit(rootDir);
  return diagnostics;
}

function repositoryLabel(repository) {
  const prefix = "https://github.com/aserdargun/aserdargun-com/tree/main/";
  if (repository.startsWith(prefix)) return repository.slice(prefix.length);
  return new URL(repository).pathname.split("/").filter(Boolean).at(-1);
}

function relatedAppUrl(app, locale) {
  // Keep existing subdomain references intact. Portal-hosted lessons need an explicit language.
  return app.address.startsWith("https://aserdargun.com/") ? applicationUrl(app, locale) : app.address;
}

function addressLabel(address) {
  const url = new URL(address);
  return url.hostname + url.pathname.replace(/\/$/, "");
}

function freshnessLabel(locale, state) {
  const labels = {
    current: label(locale, "Current", "Güncel"),
    aging: label(locale, "Review soon", "Yakında gözden geçir"),
    "needs-refresh": label(locale, "Needs refresh", "Yenilenmeli"),
  };
  return labels[state];
}

function renderFreshness({ locale, dateOnly, today }) {
  const state = getFreshnessState(dateOnly, today);
  const pulseClass = state === "current" ? " app-live-dot--pulsing" : "";
  return `<span class="freshness freshness--${state}" data-freshness-date="${escapeHtml(dateOnly)}" data-freshness-state="${state}"><span class="app-live-dot${pulseClass}" aria-hidden="true"></span><span class="freshness-label">${freshnessLabel(locale, state)}</span><time datetime="${escapeHtml(dateOnly)}">${escapeHtml(dateOnly)}</time></span>`;
}

function assertRecognizedMarkers(html) {
  for (const match of html.matchAll(/<!-- GENERATED:([^:]+):(start|end) -->/g)) {
    if (!GENERATED_BLOCKS.has(match[1])) {
      throw new Error(`Unknown generated block: ${match[1]}`);
    }
  }
}

export function replaceGeneratedBlock(html, blockName, renderedHtml) {
  if (!GENERATED_BLOCKS.has(blockName)) {
    throw new Error(`Unknown generated block: ${blockName}`);
  }

  const startMarker = `<!-- GENERATED:${blockName}:start -->`;
  const endMarker = `<!-- GENERATED:${blockName}:end -->`;
  const startIndex = html.indexOf(startMarker);
  const endIndex = html.indexOf(endMarker);

  if (
    startIndex < 0
    || endIndex < 0
    || startIndex !== html.lastIndexOf(startMarker)
    || endIndex !== html.lastIndexOf(endMarker)
    || startIndex > endIndex
  ) {
    throw new Error(`Expected exactly one ordered marker pair for ${blockName}`);
  }

  const contentStart = startIndex + startMarker.length;
  return `${html.slice(0, contentStart)}\n${renderedHtml}\n${html.slice(endIndex)}`;
}

export function renderPrimaryNavigation({ locale, page }) {
  const root = locale === "tr" ? "/tr/" : "/";
  const concepts = [
    { key: "home", label: label(locale, "Home", "Ana Sayfa"), href: root },
    { key: "applications", label: label(locale, "Applications", "Uygulamalar"), href: `${root}applications/` },
    { key: "about", label: label(locale, "About", "Hakkımda"), href: `${root}about/` },
  ];
  return [
    `  <nav class="nav-links" aria-label="${label(locale, "Primary navigation", "Ana navigasyon")}">`,
    '  <div class="nav-links__primary">',
    ...concepts.map((concept) => `    <a class="nav-links__primary-link" href="${concept.href}"${concept.key === page ? ' aria-current="page"' : ""}>${concept.label}</a>`),
    "  </div>",
    `  <details class="tools-menu"><summary>${label(locale, "Tools", "Araçlar")} ${arrow("chevron")}</summary>`,
    `  <div class="nav-links__group" data-nav-group="personal" role="group" aria-label="${label(locale, "Personal tools", "Kişisel araçlar")}">`,
    `    <span class="nav-links__section">${label(locale, "Personal tools", "Kişisel araçlar")}</span>`,
    ...["inf", "nxt", "stk"].map((code) => `    <a class="nav-links__external" href="https://${code}.aserdargun.com/" target="_blank" rel="noreferrer">${code.toUpperCase()} <span aria-hidden="true">↗</span> <span class="sr-only">${label(locale, "opens in a new tab", "yeni sekmede açılır")}</span></a>`),
    "  </div>",
    "  </details>",
    "  </nav>",
  ].join("\n");
}

export function renderSiteHeader({ locale, page, archiveWeek }) {
  const root = locale === "tr" ? "/tr/" : "/";
  if (page === "archive" && !/^\d{4}-W\d{2}$/.test(archiveWeek ?? "")) {
    throw new Error("Archive headers require a canonical week.");
  }
  const suffix = page === "home"
    ? ""
    : page === "archive" ? `now/archive/${archiveWeek}/` : `${page}/`;
  const englishHref = `/${suffix}`;
  const turkishHref = `/tr/${suffix}`;
  const panelId = `site-navigation-${page}${page === "archive" ? `-${archiveWeek}` : ""}-${locale}`;
  const pageClass = page === "home" ? "" : " site-header-page";
  const homeHref = page === "home" ? `${root}#top` : root;
  const openLabel = label(locale, "Open menu", "Menüyü aç");
  const closeLabel = label(locale, "Close menu", "Menüyü kapat");
  const currentLanguageLabel = label(locale, "Current language", "Geçerli dil");

  return [
    `  <header class="site-header${pageClass}">`,
    `    <a class="wordmark" href="${homeHref}" aria-label="${label(locale, "SG — Serdar Gündoğdu, home", "SG — Serdar Gündoğdu, ana sayfa")}">`,
    '      <span class="wordmark-mark" aria-hidden="true">SG</span>',
    "      <span>Serdar Gündoğdu</span>",
    "    </a>",
    `    <button class="nav-toggle" type="button" data-nav-toggle aria-expanded="false" aria-controls="${panelId}" aria-label="${openLabel}" data-open-label="${openLabel}" data-close-label="${closeLabel}">`,
    '      <span class="nav-toggle__bars" aria-hidden="true"><span></span><span></span><span></span></span>',
    "    </button>",
    `    <div class="nav-panel" id="${panelId}" data-nav-panel>`,
    "      <!-- GENERATED:primary-navigation:start -->",
    renderPrimaryNavigation({ locale, page }),
    "<!-- GENERATED:primary-navigation:end -->",
    '      <div class="nav-panel__footer">',
    `        <nav class="language-switch" aria-label="${label(locale, "Language selection", "Dil seçimi")}">`,
    `          <a href="${turkishHref}" lang="tr" data-language-link="tr" aria-label="TR — ${locale === "tr" ? currentLanguageLabel : "Türkçe sürüme geç"}"${locale === "tr" ? ' aria-current="page"' : ""}>TR</a>`,
    '          <span aria-hidden="true">/</span>',
    `          <a href="${englishHref}" lang="en" data-language-link="en" aria-label="EN — ${locale === "en" ? "Current language" : "İngilizce sürüme geç"}"${locale === "en" ? ' aria-current="page"' : ""}>EN</a>`,
    "        </nav>",
    `        <a class="nav-cta nav-cta--panel" href="mailto:aserdargun@gmail.com">${label(locale, "Let&apos;s talk", "Konuşalım")} ${arrow("upRight")}</a>`,
    "      </div>",
    "    </div>",
    "  </header>",
    '  <div class="nav-backdrop" data-nav-backdrop aria-hidden="true"></div>',
  ].join("\n");
}

function addNewTabAccessibilityText(html, locale) {
  const htmlText = label(locale, "opens in a new tab", "yeni sekmede açılır");
  const svgText = label(locale, "Opens in a new tab", "Yeni sekmede açılır");

  const addAttributeToken = (attributes, name, token) => {
    const match = attributes.match(new RegExp(`\\b${name}\\s*=\\s*(["'])([^"']*)\\1`, "i"));
    if (!match) return `${attributes} ${name}="${token}"`;
    if (match[2].split(/\s+/).includes(token)) return attributes;
    return attributes.replace(match[0], `${name}=${match[1]}${match[2]} ${token}${match[1]}`);
  };

  const enhanceAnchors = (source, namespace) => source.replace(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi, (anchor, rawAttributes, rawContent, anchorIndex) => {
    if (!/\btarget\s*=\s*["']_blank["']/i.test(rawAttributes)) return anchor;

    let attributes = addAttributeToken(rawAttributes, "rel", "noreferrer");
    let content = rawContent;

    if (namespace === "svg") {
      content = content.replace(/\s*<span\s+class=["']sr-only["']>[\s\S]*?<\/span>\s*/gi, "\n");
      const href = attributes.match(/\bhref\s*=\s*["']([^"']+)["']/i)?.[1] ?? "";
      const code = attributes.match(/\bdata-flow-app="([a-z]{3})"/)?.[1] ?? href.match(/^https:\/\/([a-z]{3})\.aserdargun\.com\//i)?.[1]?.toLowerCase() ?? String(anchorIndex);
      const titleId = `ld-new-tab-${code}-${locale}`;
      const visibleName = Array.from(content.matchAll(/<text\b[^>]*>([\s\S]*?)<\/text>/gi), (match) => match[1].replace(/<[^>]+>/g, "").trim()).filter(Boolean).join(" ");
      if (!/\baria-(?:label|labelledby)\s*=/i.test(attributes) && visibleName) {
        attributes += ` aria-label="${escapeHtml(visibleName)}"`;
      }
      attributes = addAttributeToken(attributes, "aria-describedby", titleId);
      content = content.replace(new RegExp(`\\s*<title\\s+id=["']${titleId}["']>[\\s\\S]*?<\\/title>\\s*`, "i"), "\n");
      content = `\n              <title id="${titleId}">${svgText}</title>${content}`;
      return `<a${attributes}>${content}</a>`;
    }

    if (!/<span\s+class=["']sr-only["']>/i.test(content)) {
      content += ` <span class="sr-only">${htmlText}</span>`;
    }
    return `<a${attributes}>${content}</a>`;
  });

  const svgScopes = [];
  const htmlWithPlaceholders = html.replace(/<svg\b[\s\S]*?<\/svg>/gi, (svg) => {
    const placeholder = `<!-- NEW_TAB_SVG_SCOPE_${svgScopes.length} -->`;
    svgScopes.push(enhanceAnchors(svg, "svg"));
    return placeholder;
  });
  const enhancedHtml = enhanceAnchors(htmlWithPlaceholders, "html");
  return svgScopes.reduce(
    (source, svg, index) => source.replace(`<!-- NEW_TAB_SVG_SCOPE_${index} -->`, svg),
    enhancedHtml,
  );
}

export function renderLivingSystem({ locale }) {
  const root = locale === "tr" ? "/tr/" : "/";
  const cards = locale === "tr" ? [
    { href: `${root}about/#journey`, eyebrow: "Yolculuk", heading: "Geçmiş", description: "Bugün geliştirdiğim sistemlerin arkasındaki mühendislik deneyimini keşfet." },
    { href: `${root}now/`, eyebrow: "Aktif", heading: "Şimdi", description: "Dikkatimin ve çalışmalarımın şimdi nereye yöneldiğini gösteren tarihli bir görünüm." },
    { href: `${root}journey/#horizon`, eyebrow: "Ufuk", heading: "Gelecek", description: "Uzun vadeli yön, fiziksel dünyada açık insansı robot mühendisliğidir." },
    { href: `${root}memory/`, eyebrow: "Yayınlanan", heading: "Bilgi", description: "Yayınladığım kararları, araştırma notlarını ve dayandıkları kaynakları incele." },
    { href: `${root}applications/`, eyebrow: "Çalışan çıktılar", heading: "Uygulamalar", description: "Birikmiş bilgi; odaklı uygulamalara, laboratuvarlara ve uzun vadeli çalışmalara dönüşür." },
  ] : [
    { href: `${root}about/#journey`, eyebrow: "Journey", heading: "Past", description: "Explore the engineering experience behind the systems I build." },
    { href: `${root}now/`, eyebrow: "Active", heading: "Now", description: "A dated view of where my attention and work are going now." },
    { href: `${root}journey/#horizon`, eyebrow: "Horizon", heading: "Future", description: "The long-term direction is open humanoid engineering in the physical world." },
    { href: `${root}memory/`, eyebrow: "Published", heading: "Knowledge", description: "Explore published decisions, research notes, and the sources behind them." },
    { href: `${root}applications/`, eyebrow: "Working outputs", heading: "Applications", description: "Accumulated knowledge becomes focused applications, labs, and long-term work." },
  ];
  const renderedCards = cards.map((card) => [
    `      <a class="living-system-card" href="${card.href}">`,
    `        <span class="living-system-card__eyebrow">${card.eyebrow}</span>`,
    `        <h2>${card.heading}</h2>`,
    `        <p>${card.description}</p>`,
    '        <span class="living-system-card__arrow" aria-hidden="true">→</span>',
    "      </a>",
  ].join("\n"));
  return [
    `    <section class="living-system" aria-labelledby="living-system-title-${locale}">`,
    `      <h2 class="sr-only" id="living-system-title-${locale}">${label(locale, "Living system", "Yaşayan sistem")}</h2>`,
    '      <div class="living-system-grid">',
    ...renderedCards,
    "      </div>",
    "    </section>",
  ].join("\n");
}

function applicationLinkIcon(kind) {
  const content = kind === "github"
    ? '<path fill="currentColor" d="M12 .75a11.25 11.25 0 0 0-3.56 21.92c.56.1.77-.24.77-.54v-2.1c-3.13.68-3.79-1.33-3.79-1.33-.51-1.3-1.25-1.64-1.25-1.64-1.02-.7.08-.69.08-.69 1.13.08 1.72 1.16 1.72 1.16 1 1.72 2.64 1.22 3.28.93.1-.73.39-1.22.71-1.5-2.5-.28-5.13-1.25-5.13-5.57 0-1.23.44-2.23 1.16-3.02-.12-.28-.5-1.43.11-2.98 0 0 .95-.3 3.09 1.15a10.77 10.77 0 0 1 5.62 0c2.14-1.45 3.09-1.15 3.09-1.15.61 1.55.23 2.7.11 2.98.72.79 1.16 1.79 1.16 3.02 0 4.33-2.63 5.29-5.14 5.57.4.35.76 1.03.76 2.08v3.09c0 .3.21.65.78.54A11.25 11.25 0 0 0 12 .75Z"/>'
    : '<g fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18M5 6.5h14M5 17.5h14"/></g>';
  return `<svg class="app-link-icon app-link-icon--${kind}" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${content}</svg>`;
}

export function renderApplicationMap({ locale, data, today, page }) {
  const applications = systemFocusApplications(data.applications);
  const summary = label(locale,
    `${applications.length} applications, from AI foundations and agent systems to digital twins and humanoid robotics. Explore the parent applications and their labs below.`,
    `Yapay zekâ temellerinden ajan sistemlerine, dijital ikizlerden insansı robotlara uzanan ${applications.length} uygulama. Ana uygulamaları ve onlara bağlı laboratuvarları keşfet.`);
  const registry = buildPortfolioRegistry({ applications, generatedAt: data.now.updatedAt });
  const sourceApplications = new Map(applications.map((application) => [application.code, application]));
  const root = locale === "tr" ? "/tr/" : "/";
  const kindLabels = {
    atlas: label(locale, "Atlas", "Atlas"),
    observatory: label(locale, "Observatory", "Gözlemevi"),
    tool: label(locale, "Tool", "Araç"),
    lab: label(locale, "Lab", "Laboratuvar"),
    horizon: label(locale, "Horizon", "Ufuk"),
    "private-system": label(locale, "Private system", "Özel sistem"),
  };
  const statusLabels = {
    idea: label(locale, "Idea", "Fikir"),
    design: label(locale, "Design", "Tasarım"),
    active: label(locale, "Active", "Aktif"),
    live: label(locale, "Live", "Yayında"),
    paused: label(locale, "Paused", "Duraklatıldı"),
    archived: label(locale, "Archived", "Arşivlendi"),
  };
  const publicMemory = new Map(data.publicMemory.map((memory) => [memory.id, memory]));
  const rows = applicationHierarchy(registry.applications).map(({ application, depth }) => {
    const sourceApplication = sourceApplications.get(application.code);
    const freshnessDate = sourceApplication.updatedAt ?? application.lastVerified;
    const status = freshnessDate
      ? renderFreshness({ locale, dateOnly: freshnessDate, today })
      : `<span class="app-updated app-updated-horizon"><span class="app-horizon-dot" aria-hidden="true"></span>${escapeHtml(application.statusLabel?.[locale] ?? statusLabels[application.status])}</span>`;
    const rowClasses = [sourceApplication.systemRole === "horizon" ? "app-row-horizon" : "", depth ? "app-row-child" : ""].filter(Boolean).join(" ");
    const rowClass = ` data-app-row data-app-code="${escapeHtml(application.code)}" data-app-layer="${escapeHtml(application.portfolioLayer ?? "")}" data-app-depth="${depth}"${application.sharedParentApps ? ` data-app-parents="${application.sharedParentApps.join(" ")}"` : ""}${application.parentApp ? ` data-app-parent="${escapeHtml(application.parentApp)}"` : ""} style="--app-depth: ${depth}"${rowClasses ? ` class="${rowClasses}"` : ""}`;
    const ownership = applicationParents(application).length ? `<small class="app-parent-label">${escapeHtml(applicationOwnership(application, locale))}</small>` : "";
    const title = escapeHtml(application.name[locale]);
    const applicationSummary = escapeHtml(application.description[locale]);
    const repository = escapeHtml(application.repositoryUrl);
    const repositoryName = escapeHtml(repositoryLabel(application.repositoryUrl));
    const address = escapeHtml(applicationUrl(sourceApplication, locale));
    const domain = escapeHtml(addressLabel(application.productionUrl));
    const guidingQuestion = sourceApplication.guidingQuestion === undefined ? "" : `<p class="app-guiding-question"><strong>${label(locale, "Guiding question", "Yönlendirici soru")}</strong>${escapeHtml(sourceApplication.guidingQuestion[locale])}</p>`;
    const nextDirection = sourceApplication.nextDirection === undefined ? "" : `<p class="app-next-direction"><strong>${label(locale, "Next direction", "Sonraki yön")}</strong>${escapeHtml(sourceApplication.nextDirection[locale])}</p>`;
    const relatedMemory = sourceApplication.relatedMemoryIds.length === 0 ? "" : [
      `                <section class="app-related-memory" aria-label="${label(locale, "Related knowledge", "İlgili bilgi")}">`,
      `                  <h3>${label(locale, "Related knowledge", "İlgili bilgi")} <span class="app-related-memory__count">${sourceApplication.relatedMemoryIds.length} ${label(locale, sourceApplication.relatedMemoryIds.length === 1 ? "record" : "records", "kayıt")}</span></h3>`,
      "                  <ul>",
      ...sourceApplication.relatedMemoryIds.map((memoryId) => {
        const memory = publicMemory.get(memoryId);
        return `                    <li><a href="${root}memory/#memory-${escapeHtml(memoryId)}">${escapeHtml(memory.title[locale])}</a></li>`;
      }),
      "                  </ul>",
      "                </section>",
    ].join("\n");
    const evidenceDates = [
      ["researchCutoff", "Research cutoff", "Araştırma kesiti"],
      ["lastVerified", "Verified", "Doğrulandı"],
      ["lastReleased", "Released", "Yayınlandı"],
    ].filter(([key]) => application[key] !== undefined).map(([key, en, tr]) => {
      const date = escapeHtml(application[key]);
      const release = key === "lastReleased" && application.releaseSha
        ? `<code>${escapeHtml(application.releaseSha.slice(0, 8))}</code>` : "";
      return `                  <div><dt>${label(locale, en, tr)}</dt><dd><time datetime="${date}">${date}</time>${release}</dd></div>`;
    }).join("\n");
    const evidenceCounts = [
      application.sourceCount === undefined || application.sourceCount === null ? null
        : `${application.sourceCount} ${label(locale, application.sourceCount === 1 ? "source" : "sources", application.sourceCount === 1 ? "kaynak" : "kaynak")}`,
      application.claimCount === undefined || application.claimCount === null ? null
        : `${application.claimCount} ${label(locale, application.claimCount === 1 ? "claim" : "claims", application.claimCount === 1 ? "iddia" : "iddia")}`,
    ].filter(Boolean);
    const evidenceScale = evidenceCounts.length === 0 ? "" : `                  <div><dt>${label(locale, "Evidence", "Kanıt")}</dt><dd>${evidenceCounts.join(" · ")}</dd></div>`;
    // textContent joins adjacent tags. Keep spaces between searchable fields,
    // otherwise the EVL code and its “AI …” title accidentally contain “VLA”.
    const searchTerms = sourceApplication.searchTerms;
    const applicationDetails = [
      searchTerms ? `                <span hidden>${escapeHtml([application.name[locale === "en" ? "tr" : "en"], ...searchTerms].join(" "))}</span>` : "",
      '                <dl class="app-record-meta">',
      `                  <div><dt>${label(locale, "Kind", "Tür")}</dt><dd>${kindLabels[application.type]}</dd></div>`,
      `                  <div><dt>${label(locale, "Status", "Durum")}</dt><dd>${escapeHtml(application.statusLabel?.[locale] ?? statusLabels[application.status])}</dd></div>`,
      evidenceScale,
      evidenceDates,
      "                </dl>",
      guidingQuestion,
      nextDirection,
      relatedMemory,
    ].filter(Boolean).join("\n");
    return `              <tr${rowClass}><th scope="row">${application.code === "dcl" ? '<span class="app-child-marker" aria-hidden="true">|-</span>' : ""}<img class="app-symbol" src="/icons/apps/${escapeHtml(application.code)}.svg" width="26" height="26" loading="lazy" alt=""><code>${escapeHtml(application.code)}</code></th> <td>${ownership} <strong>${title}</strong> <span>${applicationSummary}</span> ${status}\n<details class="app-evidence"><summary>${label(locale, "Evidence & related knowledge", "Kanıt ve ilgili bilgi")}</summary>${applicationDetails}</details></td> <td><a href="${repository}" target="_blank" rel="noreferrer">${applicationLinkIcon("github")}<code>${repositoryName}</code> <span aria-hidden="true">↗</span></a></td> <td><a href="${address}" target="_blank" rel="noreferrer">${applicationLinkIcon("web")}${domain} <span aria-hidden="true">↗</span></a></td></tr>`;
  });

  return [
    "          <div class=\"app-map-intro\">",
    `            <p class="app-map-kicker">${label(locale, "Application map · explore the portfolio", "Uygulama haritası · portföyü keşfet")}</p>`,
    `            <${page === "applications" ? "h1" : "h2"} id="app-map-title">${label(locale, "One portfolio. Focused applications.", "Tek portföy. Odaklı uygulamalar.")}</${page === "applications" ? "h1" : "h2"}>`,
    `            <p id="app-map-description">${escapeHtml(summary)} ${label(locale, "Each three-letter code links the application to its repository and its address on", "Üç harfli kod, her uygulamayı kaynak kodu deposuyla ve")} <code>aserdargun.com</code>${label(locale, ".", " üzerindeki adresiyle eşleştirir.")}</p>`,
    "          </div>",
    `          <div class="app-discovery" data-app-controls hidden>
            <div class="app-discovery__search"><label for="app-search-${locale}">${label(locale, "Find an application", "Uygulama bul")}</label><input id="app-search-${locale}" data-app-search type="search" placeholder="${label(locale, "Name, code, or topic", "Ad, kod veya konu")}" autocomplete="off" aria-controls="app-table-${locale}"></div>
            <div><label for="app-layer-${locale}">${label(locale, "System layer", "Sistem katmanı")}</label><select id="app-layer-${locale}" data-app-layer-filter aria-controls="app-table-${locale}"><option value="all">${label(locale, "All layers", "Tüm katmanlar")}</option>${[
              ["foundation", "Foundation", "Temel"], ["agent-system", "Agent system", "Ajan sistemi"], ["assurance", "Assurance", "Güvence"], ["deployment", "Deployment", "Dağıtım"], ["physical-ai", "Physical AI", "Fiziksel AI"], ["learning-game", "Learning game", "Öğrenme oyunu"],
            ].map(([key,en,tr]) => `<option value="${key}">${label(locale,en,tr)}</option>`).join("")}</select></div>
            <p class="app-discovery__count" data-app-count role="status" aria-live="polite"></p>
          </div>`,
    "          <div class=\"app-map-table-wrap\" role=\"region\" aria-labelledby=\"app-map-title\" tabindex=\"0\">",
    `          <table id="app-table-${locale}">`,
    `            <thead><tr><th scope="col">${label(locale, "Code", "Kod")}</th><th scope="col">${label(locale, "Application", "Uygulama")}</th><th scope="col">${label(locale, "Repository", "Repo")}</th><th scope="col">${label(locale, "Address", "Adres")}</th></tr></thead>`,
    "            <tbody>",
    ...rows,
    "            </tbody>",
    "          </table>",
    `          <p class="app-empty" data-app-empty hidden>${label(locale, "No applications match. Try another term or choose all layers.", "Eşleşen uygulama yok. Başka bir terim dene veya tüm katmanları seç.")}</p>`,
    "          </div>",
  ].join("\n");
}

export { renderSystemFocus };

function practiceApplications(data) {
  return data.applications.filter((app) => applicationParents(app).length && app.parentApp !== "swi");
}

export function renderPracticeLabs({ locale, data }) {
  return [
    `      <section class="learning-horizon practice-labs" aria-labelledby="practice-title-${locale}">`,
    `        <p class="learning-horizon-kicker">${label(locale, "From research to hands-on learning", "Araştırmadan uygulamalı öğrenmeye")}</p>`,
    `        <h3 id="practice-title-${locale}">${label(locale, "Explore an idea. Run an experiment.", "Bir fikri keşfet. Bir deney yap.")}</h3>`,
    `        <p>${label(locale, "Follow each research application into its companion learning experience. These links describe learning relationships; each application runs independently.", "Her araştırma uygulamasından ona bağlı öğrenme deneyimine geç. Bu bağlantılar öğrenme ilişkilerini gösterir; her uygulama bağımsız çalışır.")}</p>`,
    '        <div class="swarm-labs__grid">',
    ...practiceApplications(data).map((app) => {
      const parents = applicationParents(app).map((code) => data.applications.find((candidate) => candidate.code === code));
      const parentCodes = parents.map((parent) => parent.code.toUpperCase()).join(" + ");
      return [
        `          <article class="swarm-lab" data-practice-lab="${app.code}" ${app.sharedParentApps ? `data-learning-parents="${app.sharedParentApps.join(" ")}"` : `data-learning-parent="${app.parentApp}"`}>`,
        `            <p class="swarm-lab__identity"><code>${parentCodes} → ${app.code.toUpperCase()}</code><span>${escapeHtml(app.statusLabel[locale])}</span></p>`,
        `            <h4>${escapeHtml(app.guidingQuestion[locale])}</h4>`,
        `            <p>${escapeHtml(app.summary[locale])}</p>`,
        ...parents.map((parent) => `            <a class="learning-horizon-link" href="${escapeHtml(relatedAppUrl(parent, locale))}" target="_blank" rel="noreferrer">${label(locale, "Research", "Araştırma")} · ${parent.code.toUpperCase()} ↗</a>`),
        `            <a class="learning-horizon-link" href="${escapeHtml(relatedAppUrl(app, locale))}" target="_blank" rel="noreferrer">${label(locale, "Explore", "Keşfet")} · ${app.code.toUpperCase()} ↗</a>`,
        "          </article>",
      ].join("\n");
    }),
    "        </div>",
    "      </section>",
  ].join("\n");
}

export function renderCompanionLinks({ locale, data, parentCode }) {
  const labs = data.applications.filter((app) => applicationParents(app).includes(parentCode));
  return labs.map((app) => `<p class="learning-companion" data-companion-of="${parentCode}"><strong>${label(locale, app.kind === "tool" ? "Explore the companion learning tool" : "Try the companion lab", app.kind === "tool" ? "Eşlikçi öğrenme aracını keşfet" : "Eşlikçi laboratuvarı dene")}</strong> · <a href="${escapeHtml(relatedAppUrl(app, locale))}" target="_blank" rel="noreferrer">${app.code.toUpperCase()} ↗</a><br>${escapeHtml(app.guidingQuestion[locale])}${app.kind === "tool" ? `<br>${escapeHtml(app.summary[locale])}` : ""}</p>`).join("\n");
}

export function renderDeploymentLab({ locale, data }) {
  const app = data.applications.find(({ code }) => code === "dcl");
  if (!app) return "";
  return `<aside class="learning-node learning-decision-lab" data-deployment-lab="dcl" data-learning-parents="${applicationParents(app).join(" ")}" aria-labelledby="deployment-lab-${locale}">
    <p class="learning-track-app">${escapeHtml(applicationOwnership(app, locale))} · DCL</p>
    <h3 id="deployment-lab-${locale}">${escapeHtml(app.title[locale])}</h3>
    <p class="learning-question learning-decision-question">${escapeHtml(app.guidingQuestion[locale])}</p>
    <p>${escapeHtml(app.summary[locale])}</p>
    <a class="learning-horizon-link" href="${escapeHtml(app.address)}" target="_blank" rel="noreferrer">${label(locale, "Compare deployment choices", "Dağıtım seçeneklerini karşılaştır")} ↗</a>
  </aside>`;
}

export function renderSwarmLabs({ locale, data }) {
  const parent = data.applications.find(({ code }) => code === "swi");
  const labs = data.applications.filter(({ parentApp }) => parentApp === "swi");
  if (!parent || labs.length === 0) return "";
  return [
    `        <div class="swarm-labs" data-swarm-parent="swi" role="group" aria-labelledby="swarm-labs-title-${locale}">`,
    `          <p class="swarm-labs__kicker">${label(locale, "SWI · collective intelligence in practice", "SWI · deneylerle kolektif zekâ")}</p>`,
    `          <h4 id="swarm-labs-title-${locale}">${label(locale, "From research to colony experiments", "Araştırmadan koloni deneylerine")}</h4>`,
    `          <p>${label(locale, "Start with the mechanisms in SWI, then explore them in its two independent laboratories. Change a parameter, keep the same seed, and observe how local decisions shape the colony.", "Önce SWI’deki mekanizmaları incele, sonra onun altındaki iki bağımsız laboratuvarda dene. Bir parametreyi değiştir, aynı rastgelelik tohumunu koru ve yerel kararların koloniyi nasıl şekillendirdiğini gözle.")}</p>`,
    '          <div class="swarm-labs__grid">',
    ...labs.map((lab) => [
      `            <article class="swarm-lab" data-swarm-lab="${escapeHtml(lab.code)}">`,
      `              <p class="swarm-lab__identity"><code>${escapeHtml(lab.code.toUpperCase())}</code><span>${escapeHtml(lab.statusLabel[locale])}</span></p>`,
      `              <h5>${escapeHtml(lab.guidingQuestion[locale])}</h5>`,
      `              <p>${escapeHtml(lab.summary[locale])}</p>`,
      `              <a class="learning-horizon-link" href="${escapeHtml(lab.address)}" target="_blank" rel="noreferrer">${label(locale, `Open ${lab.code.toUpperCase()} lab`, `${lab.code.toUpperCase()} laboratuvarını aç`)} <span aria-hidden="true">↗</span></a>`,
      "            </article>",
    ].join("\n")),
    "          </div>",
    `          <p class="swarm-labs__note">${label(locale, "ANT and BEE own these educational simulations. Their results are model observations, not biological field measurements or evidence that an SWI agent recipe works. SWI exports experiment plans; it does not run agents or automatically import laboratory results.", "Bu eğitim simülasyonları ANT ve BEE’ye aittir. Sonuçlar model gözlemleridir; biyolojik saha ölçümü veya SWI ajan reçetesinin başarısına kanıt değildir. SWI deney planlarını dışa aktarır; ajan çalıştırmaz ve laboratuvar sonuçlarını otomatik almaz.")}</p>`,
    "        </div>",
  ].join("\n");
}

export function renderNowCards({ locale, data }) {
  const order = ["week", "month", "long-term"];
  const timeframeLabels = {
    week: label(locale, "This week", "Bu hafta"),
    month: label(locale, "This month", "Bu ay"),
    "long-term": label(locale, "Long-term focus", "Uzun vadeli odak"),
  };
  return order.map((timeframe, index) => {
    const item = data.now.items.find((candidate) => candidate.timeframe === timeframe);
    const tags = item.tags.map((tag) => {
      const language = tag.en === tag.tr ? ' lang="en"' : "";
      return `          <li${language}>${escapeHtml(tag[locale])}</li>`;
    }).join("\n");
    return [
      '      <article class="now-card now-card-this">',
      `        <p class="now-card-label"><span aria-hidden="true">${String(index + 1).padStart(2, "0")}</span>${timeframeLabels[timeframe]}</p>`,
      `        <h2>${escapeHtml(item.title[locale])}</h2>`,
      `        <p>${escapeHtml(item.summary[locale])}</p>`,
      '        <ul class="now-tags">',
      tags,
      "        </ul>",
      "      </article>",
    ].join("\n");
  }).join("\n");
}

export function renderNowContent({ locale, data, today, archiveLinks = [] }) {
  const archiveRoot = locale === "tr" ? "/tr/now/archive/" : "/now/archive/";
  const sortedArchiveLinks = [...archiveLinks].sort((left, right) => right.week.localeCompare(left.week));
  const archiveSection = sortedArchiveLinks.length === 0 ? "" : [
    `    <section class="now-archive" aria-label="${label(locale, "Weekly archives", "Haftalık arşivler")}">`,
    `      <h2>${label(locale, "Weekly archives", "Haftalık arşivler")}</h2>`,
    '      <ol class="now-archive-list">',
    ...sortedArchiveLinks.map(({ week, updatedAt }) => [
      "        <li>",
      `          <time datetime="${escapeHtml(updatedAt)}">${escapeHtml(updatedAt)}</time>`,
      `          <span><a class="now-archive-link" href="${archiveRoot}${escapeHtml(week)}/">${escapeHtml(week)}</a></span>`,
      "        </li>",
    ].join("\n")),
    "      </ol>",
    "    </section>",
  ].join("\n");
  return [
    "    <section class=\"now-hero\">",
    `      <p class="now-kicker">${renderFreshness({ locale, dateOnly: data.now.updatedAt, today })} · ${locale === "tr" ? `${Number(data.now.week.slice(-2))}. hafta` : `Week ${Number(data.now.week.slice(-2))}`}</p>`,
    `      <h1>${label(locale, "Current work,<br><em>long-term direction.</em>", "Güncel çalışmalar,<br><em>uzun vadeli yön.</em>")}</h1>`,
    `      <p class="now-intro">${label(locale, "A dated view of what I am building, learning, and working toward. Explore this week’s focus, this month’s work, and the long-term direction.", "Ne geliştirdiğimi, ne öğrendiğimi ve nereye ilerlediğimi gösteren tarihli bir görünüm. Bu haftanın odağını, bu ayın çalışmalarını ve uzun vadeli yönümü incele.")}</p>`,
    "    </section>",
    `    <section class="now-grid" aria-label="${escapeHtml(label(locale, "Current focus", "Şu anki odak"))}">`,
    renderNowCards({ locale, data }),
    "    </section>",
    archiveSection,
  ].filter(Boolean).join("\n");
}

export function renderPublicMemory({ locale, data }) {
  if (data.publicMemory.length === 0) {
    return `      <p class="memory-empty">${label(locale, "No public memory snapshots have been approved yet.", "Henüz onaylanmış kamusal hafıza kaydı yok.")}</p>`;
  }

  const typeLabels = {
    event: label(locale, "Event", "Olay"),
    decision: label(locale, "Decision", "Karar"),
    learning: label(locale, "Learning", "Öğrenme"),
    plan: label(locale, "Plan", "Plan"),
    project: label(locale, "Project", "Proje"),
    publication: label(locale, "Publication", "Yayın"),
  };
  const applications = new Map(data.applications.map((application) => [application.code, application]));
  const conceptLabels = {
    evaluation: ["Evaluation", "Değerlendirme"], release: ["Release", "Sürüm"],
    "human-review": ["Human review", "İnsan incelemesi"], context: ["Context", "Bağlam"],
    security: ["Security", "Güvenlik"], "local-ai": ["Local AI", "Yerel AI"],
    cloud: ["Cloud", "Bulut"], deployment: ["Deployment", "Dağıtım"],
    "world-models": ["World models", "Dünya modelleri"], "digital-twins": ["Digital twins", "Dijital ikizler"],
    "physical-ai": ["Physical AI", "Fiziksel AI"], "human-control": ["Human control", "İnsan kontrolü"],
    authority: ["Authority", "Yetki"], safety: ["Safety", "Emniyet"],
    evidence: ["Evidence", "Kanıt"], mcp: ["MCP", "MCP"], vllm: ["vLLM", "vLLM"],
    "local-inference": ["Local inference", "Yerel çıkarım"], azure: ["Azure", "Azure"],
    "world-model": ["World models", "Dünya modelleri"], openusd: ["OpenUSD", "OpenUSD"],
    "humanoid-robotics": ["Humanoid robotics", "İnsansı robotik"],
    "human-authority": ["Human authority", "İnsan yetkisi"],
  };
  const conceptLabel = (key) => {
    if (applications.has(key)) return applications.get(key).title[locale];
    const text = conceptLabels[key];
    return text ? label(locale, ...text) : key.replaceAll("-", " ");
  };
  const externalArrow = '<span aria-hidden="true">↗</span>';
  const cards = data.publicMemory.map((memory) => {
    const isPublishedRecord = memory.content !== undefined;
    const tags = memory.tags.length === 0 ? "" : [
      `        <ul class="memory-card__tags" aria-label="${label(locale, "Tags", "Etiketler")}">`,
      ...memory.tags.map((tag) => `          <li>${escapeHtml(conceptLabel(tag))}</li>`),
      "        </ul>",
    ].join("\n");
    const relatedApplications = memory.relatedApplicationCodes.length === 0 ? "" : [
      `        <section class="memory-card__related" aria-label="${label(locale, "Related applications", "İlgili uygulamalar")}">`,
      `          <h3>${label(locale, "Related applications", "İlgili uygulamalar")}</h3>`,
      "          <ul>",
      ...memory.relatedApplicationCodes.map((code) => {
        const application = applications.get(code);
        return `            <li><a href="${escapeHtml(relatedAppUrl(application, locale))}" target="_blank" rel="noreferrer"><code>${escapeHtml(code)}</code> <span>${escapeHtml(application.title[locale])}</span> ${externalArrow}</a></li>`;
      }),
      "          </ul>",
      "        </section>",
    ].join("\n");
    const evidence = memory.evidenceUrls.length === 0 ? "" : [
      `        <section class="memory-card__evidence" aria-label="${label(locale, "Evidence", "Kanıt")}">`,
      `          <h3>${label(locale, "Evidence", "Kanıt")}</h3>`,
      "          <ul>",
      ...memory.evidenceUrls.map((url, index) => `            <li><a href="${escapeHtml(url)}" target="_blank" rel="noreferrer">${label(locale, "Evidence", "Kanıt")} ${index + 1} ${externalArrow}</a></li>`),
      "          </ul>",
      "        </section>",
    ].join("\n");
    const content = !isPublishedRecord ? "" : [
      '        <div class="memory-card__content">',
      `          <p>${escapeHtml(memory.content[locale])}</p>`,
      "        </div>",
    ].join("\n");
    const limitations = !isPublishedRecord ? "" : [
      '        <section class="memory-card__limitations">',
      `          <h3>${label(locale, "Limitations", "Sınırlamalar")}</h3>`,
      `          <p>${escapeHtml(memory.limitations[locale])}</p>`,
      "        </section>",
    ].join("\n");
    const sources = !isPublishedRecord ? "" : [
      '        <section class="memory-card__sources">',
      `          <h3>${label(locale, "Sources", "Kaynaklar")}</h3>`,
      "          <ul>",
      ...memory.sources.map((source) => `            <li><a href="${escapeHtml(source.url)}" target="_blank" rel="noreferrer">${escapeHtml(source.label)} ${externalArrow}</a><time datetime="${escapeHtml(source.verifiedAt)}">${escapeHtml(source.verifiedAt)}</time></li>`),
      "          </ul>",
      "        </section>",
    ].join("\n");
    const relatedEntities = !isPublishedRecord || memory.relatedEntityIds.length === 0 ? "" : [
      '        <section class="memory-card__entities">',
      `          <h3>${label(locale, "Related concepts", "İlgili kavramlar")}</h3>`,
      "          <ul>",
      ...memory.relatedEntityIds.map((entityId) => `            <li data-entity-id="${escapeHtml(entityId)}"><span>${escapeHtml(conceptLabel(entityId.slice(7)))}</span></li>`),
      "          </ul>",
      "        </section>",
    ].join("\n");
    const dates = isPublishedRecord ? [
      '        <dl class="memory-card__dates">',
      `          <div><dt>${label(locale, "Created", "Oluşturuldu")}</dt><dd><time datetime="${escapeHtml(memory.createdAt)}">${escapeHtml(memory.createdAt)}</time></dd></div>`,
      `          <div><dt>${label(locale, "Verified", "Doğrulandı")}</dt><dd><time datetime="${escapeHtml(memory.verifiedAt)}">${escapeHtml(memory.verifiedAt)}</time></dd></div>`,
      "        </dl>",
    ].join("\n") : [
      '        <dl class="memory-card__dates">',
      `          <div><dt>${label(locale, "Published", "Yayınlandı")}</dt><dd><time datetime="${escapeHtml(memory.publishedAt)}">${escapeHtml(memory.publishedAt)}</time></dd></div>`,
      `          <div><dt>${label(locale, "Updated", "Güncellendi")}</dt><dd><time datetime="${escapeHtml(memory.updatedAt)}">${escapeHtml(memory.updatedAt)}</time></dd></div>`,
      "        </dl>",
    ].join("\n");
    const sourceSnapshot = isPublishedRecord ? "" : `        <a class="memory-card__source" href="${escapeHtml(memory.sourceUrl)}" target="_blank" rel="noreferrer">${escapeHtml(memory.sourceLabel)} ${externalArrow}</a>`;
    return [
      `      <article class="memory-card" id="memory-${escapeHtml(memory.id)}" data-memory-id="${escapeHtml(memory.id)}">`,
      `        <p class="memory-card__type">${typeLabels[memory.type]}</p>`,
      `        <h2>${escapeHtml(memory.title[locale])}</h2>`,
      `        <p class="memory-card__summary">${escapeHtml(memory.summary[locale])}</p>`,
      content,
      dates,
      tags,
      relatedApplications,
      relatedEntities,
      limitations,
      sources,
      evidence,
      sourceSnapshot,
      "      </article>",
    ].filter(Boolean).join("\n");
  });
  const contents = [
    `<nav class="memory-contents" aria-label="${label(locale, "Published notes", "Yayınlanan notlar")}">`,
    `<p>${data.publicMemory.length} ${label(locale, "published notes · choose a topic", "yayınlanmış not · bir konu seç")}</p>`,
    "<ol>",
    ...data.publicMemory.map((memory, index) => `<li><a href="#memory-${escapeHtml(memory.id)}"><span aria-hidden="true">${String(index + 1).padStart(2, "0")}</span>${escapeHtml(memory.title[locale])}</a></li>`),
    "</ol></nav>",
  ].join("\n");
  return [contents, '<div class="memory-list">', ...cards, "</div>"].join("\n");
}

export function renderJourneyEvidence({ locale, data, documentHtml }) {
  if (data.journeyEvidence.length === 0) return "";
  assertJourneyStages(documentHtml, data.journeyEvidence);

  const applications = new Map(data.applications.map((application) => [application.code, application]));
  const externalArrow = '<span aria-hidden="true">↗</span>';
  const cards = data.journeyEvidence.map((evidence) => {
    const targetId = `journey-stage-${evidence.stage}`;
    const period = evidence.period === null
      ? ""
      : `        <p class="journey-evidence-card__period">${escapeHtml(evidence.period)}</p>`;
    const links = evidence.evidenceUrls.length === 0 ? "" : [
      `        <section class="journey-evidence-card__evidence" aria-label="${label(locale, "Evidence", "Kanıt")}">`,
      `          <h3>${label(locale, "Evidence", "Kanıt")}</h3>`,
      "          <ul>",
      ...evidence.evidenceUrls.map((url, index) => `            <li><a href="${escapeHtml(url)}" target="_blank" rel="noreferrer">${label(locale, "Evidence", "Kanıt")} ${index + 1} ${externalArrow}</a></li>`),
      "          </ul>",
      "        </section>",
    ].join("\n");
    const relatedApplications = evidence.relatedApplicationCodes.length === 0 ? "" : [
      `        <section class="journey-evidence-card__applications" aria-label="${label(locale, "Related applications", "İlgili uygulamalar")}">`,
      `          <h3>${label(locale, "Related applications", "İlgili uygulamalar")}</h3>`,
      "          <ul>",
      ...evidence.relatedApplicationCodes.map((code) => {
        const application = applications.get(code);
        return `            <li><a href="${escapeHtml(relatedAppUrl(application, locale))}" target="_blank" rel="noreferrer"><code>${escapeHtml(code)}</code> ${escapeHtml(application.title[locale])} ${externalArrow}</a></li>`;
      }),
      "          </ul>",
      "        </section>",
    ].join("\n");
    return [
      `      <li><article class="journey-evidence-card" data-journey-stage="${escapeHtml(evidence.stage)}">`,
      `        <p class="journey-evidence-card__stage"><a href="#${targetId}">${label(locale, "Stage", "Aşama")} ${escapeHtml(evidence.stage)}</a></p>`,
      period,
      `        <p class="journey-evidence-card__decision">${escapeHtml(evidence.decision[locale])}</p>`,
      links,
      relatedApplications,
      "      </article></li>",
    ].filter(Boolean).join("\n");
  });
  return [
    `    <section class="journey-evidence" aria-labelledby="journey-evidence-title-${locale}">`,
    '      <div class="journey-evidence-inner">',
    `        <h2 id="journey-evidence-title-${locale}">${label(locale, "Career story", "Kariyerim")}</h2>`,
    '        <ol class="journey-evidence-list">',
    ...cards,
    "        </ol>",
    "      </div>",
    "    </section>",
  ].join("\n");
}

export function renderDocument({ html, page, locale, data, today, archiveLinks = [] }) {
  if (!(page in REQUIRED_PAGE_BLOCKS)) throw new Error(`Unknown render page: ${page}`);
  if (!['en', 'tr'].includes(locale)) throw new Error(`Unknown render locale: ${locale}`);
  assertValidLivingSystemData(data, { today });
  assertRecognizedMarkers(html);
  if (page === "home") {
    // Keep homepage descriptions and structured metadata in step with the catalog.
    html = html.replace(/\b\d+(?= industrial AI applications| uygulamayı etkileşimli zihin)/g, String(data.applications.length));
  }

  const renderers = {
    "site-header": () => renderSiteHeader({ locale, page }),
    "primary-navigation": () => renderPrimaryNavigation({ locale, page }),
    "living-system": () => renderLivingSystem({ locale, data, today }),
    "application-map": () => renderApplicationMap({ locale, data, today, page }),
    "system-focus": () => renderSystemFocus({ locale }),
    "selected-work": () => renderSelectedWork({ locale, data }),
    "field-story": () => renderFieldStory({ locale }),
    "swarm-labs": () => renderSwarmLabs({ locale, data }),
    "practice-labs": () => renderPracticeLabs({ locale, data }),
    ...Object.fromEntries(["gpu", "usl", "llm", "hns"].map((parentCode) => [`${parentCode}-practice`, () => renderCompanionLinks({ locale, data, parentCode })])),
    "deployment-lab": () => renderDeploymentLab({ locale, data }),
    "learning-diagram": () => renderLearningDiagram({ locale, data }),
    "now-content": () => renderNowContent({ locale, data, today, archiveLinks }),
    "public-memory": () => renderPublicMemory({ locale, data }),
    "journey-evidence": () => renderJourneyEvidence({ locale, data, documentHtml: html }),
  };

  for (const blockName of REQUIRED_PAGE_BLOCKS[page]) {
    if (!html.includes(`<!-- GENERATED:${blockName}:start -->`)) {
      throw new Error(`Expected generated block ${blockName} for ${page}`);
    }
  }
  const presentBlocks = [...GENERATED_BLOCKS].filter((blockName) => html.includes(`<!-- GENERATED:${blockName}:start -->`));

  const rendered = presentBlocks.reduce(
    (rendered, blockName) => replaceGeneratedBlock(rendered, blockName, renderers[blockName]()),
    html,
  );
  return addNewTabAccessibilityText(rendered, locale);
}

export async function renderSite({ rootDir, data, today }) {
  assertValidLivingSystemData(data, {
    today,
    sourcePath: path.join(rootDir, "data", "living-system.json"),
  });
  const [sourceDocuments, archiveLinks] = await Promise.all([
    Promise.all(SITE_DOCUMENTS.map(async (document) => ({
      ...document,
      html: await readFile(path.join(rootDir, document.relativePath), "utf8"),
    }))),
    readArchiveLinks(rootDir, { expectedCardCount: data.now.items.length }),
  ]);
  const renderedDocuments = sourceDocuments.map((document) => ({
    ...document,
    output: renderDocument({ ...document, data, today, archiveLinks }),
  }));
  for (const document of renderedDocuments.filter(({ page }) => page === "memory")) {
    validatePublicMemoryDocument({
      html: document.output,
      locale: document.locale,
      expectedCount: data.publicMemory.length,
      relativePath: document.relativePath,
    });
  }
  const privacyDiagnostics = renderedDocuments.flatMap(({ relativePath, output }) => (
    scanPublicHtmlPrivacy({ relativePath, html: output })
  ));
  if (privacyDiagnostics.length > 0) {
    throw new Error(`Public HTML privacy validation failed:\n${privacyDiagnostics.join("\n")}`);
  }
  return renderedDocuments;
}

function parseTestToday(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error("LIVING_SYSTEM_TODAY must be a real YYYY-MM-DD calendar date.");
  }
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.valueOf()) || date.toISOString().slice(0, 10) !== value) {
    throw new Error("LIVING_SYSTEM_TODAY must be a real YYYY-MM-DD calendar date.");
  }
  return date;
}

async function runCli() {
  const args = process.argv.slice(2);
  if (args.some((argument) => argument !== "--check")) {
    throw new Error("Usage: node tools/render-living-system.mjs [--check]");
  }
  const check = args.includes("--check");
  const requestedToday = process.env.LIVING_SYSTEM_TODAY;
  if (requestedToday && process.env.NODE_ENV !== "test") {
    throw new Error("LIVING_SYSTEM_TODAY is available only in tests.");
  }
  const today = requestedToday ? parseTestToday(requestedToday) : new Date();
  const rootDir = process.cwd();
  const data = await loadLivingSystemData(path.join(rootDir, "data", "living-system.json"));
  const documents = await renderSite({ rootDir, data, today });
  const guide = await readFile(path.join(rootDir, "llms.txt"), "utf8");
  documents.push({
    relativePath: "llms.txt",
    html: guide,
    output: guide.replace(/(learning map with |Search )\d+(?= applications\b)/g, (_, prefix) => prefix + data.applications.length),
  });
  const stale = documents.filter((document) => document.html !== document.output);

  if (check) {
    for (const document of stale) console.log(document.relativePath);
    if (stale.length > 0) process.exitCode = 1;
    return;
  }
  await Promise.all(stale.map((document) => writeFile(path.join(rootDir, document.relativePath), document.output)));
}

const invokedAsCli = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (invokedAsCli) {
  runCli().catch((error) => {
    console.error(error.stack ?? error.message);
    process.exitCode = 1;
  });
}
