import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import * as dom from "./active-html-model.mjs";
import { archiveUrls, label } from "./site-markup.mjs";

export function assertJourneyStages(documentHtml, evidence) {
  const fail = (stage = evidence[0].stage) => {
    const targetId = `journey-stage-${stage}`;
    throw new Error(`journeyEvidence[${stage}] requires exactly one active career stage target #${targetId}`);
  };
  let tree, body;
  try {
    tree = dom.parseActiveHtml(documentHtml);
    ({ body } = dom.activeDocumentScope(tree));
  } catch {
    fail();
  }
  if (dom.elementsByTag(tree, "plaintext").length !== 0) fail();

  // Template content is inert, but its IDs must still be unique.
  const ids = new Map();
  for (const node of dom.elements(tree, { includeTemplateContents: true })) {
    const id = dom.attribute(node, "id");
    if (id !== null) ids.set(id, ids.has(id) ? null : node);
  }
  const journey = ids.get("journey");
  if (!journey || journey.tagName !== "div" || !dom.hasClass(journey, "story-content")
    || !dom.isActive(journey) || !dom.isDescendantOf(journey, body)) fail();
  const timelines = dom.elementsByTag(journey, "ol")
    .filter((node) => dom.hasClass(node, "timeline")
      && dom.hasAttribute(node, "data-timeline") && dom.isActive(node));
  if (timelines.length !== 1) fail();

  for (const { stage } of evidence) {
    const target = ids.get(`journey-stage-${stage}`);
    if (!target || target.parent !== timelines[0] || target.tagName !== "li"
      || !dom.hasClass(target, "timeline-step") || !dom.hasAttribute(target, "data-timeline-step")
      || !dom.isActive(target)) fail(stage);
  }
}

function assertArchiveSkeleton(condition, week, locale, message) {
  if (!condition) throw new Error(`Now archive ${week} ${locale} document skeleton ${message}.`);
}

function validateArchiveDocumentSkeleton({ tree, week, locale }) {
  assertArchiveSkeleton(
    dom.elementsByTag(tree, "plaintext").length === 0,
    week,
    locale,
    "must not contain an active plaintext element that makes following browser content inert",
  );
  assertArchiveSkeleton(
    dom.elementsByTag(tree, "base").length === 0,
    week,
    locale,
    "must not contain an active base element before relative navigation is trusted",
  );
  const rootElements = dom.directElements(tree);
  const allHtmlElements = dom.elementsByTag(tree, "html");
  assertArchiveSkeleton(
    rootElements.length === 1
      && rootElements[0].tagName === "html"
      && allHtmlElements.length === 1
      && rootElements[0] === allHtmlElements[0]
      && dom.hasOnlyWhitespaceTextChildren(tree),
    week,
    locale,
    "must contain only one top-level html element outside whitespace and doctype",
  );
  const [htmlElement] = rootElements;
  const htmlChildren = dom.directElements(htmlElement);
  const allHeadElements = dom.elementsByTag(tree, "head");
  const allBodyElements = dom.elementsByTag(tree, "body");
  assertArchiveSkeleton(
    htmlChildren.length === 2
      && htmlChildren[0].tagName === "head"
      && htmlChildren[1].tagName === "body"
      && allHeadElements.length === 1
      && allBodyElements.length === 1
      && htmlChildren[0] === allHeadElements[0]
      && htmlChildren[1] === allBodyElements[0]
      && dom.hasOnlyWhitespaceTextChildren(htmlElement),
    week,
    locale,
    "must contain exactly one direct ordered head and body",
  );
  const [head, body] = htmlChildren;
  const headers = dom.elementsByTag(tree, "header");
  const backdrops = dom.elementsByTag(tree, "div")
    .filter((node) => dom.hasAttribute(node, "data-nav-backdrop"));
  const mains = dom.elementsByTag(tree, "main");
  const footers = dom.elementsByTag(tree, "footer");
  assertArchiveSkeleton(
    headers.length === 1
      && backdrops.length === 1
      && mains.length === 1
      && footers.length === 1
      && headers[0].parent === body
      && backdrops[0].parent === body
      && mains[0].parent === body
      && footers[0].parent === body
      && headers[0].start < backdrops[0].start
      && backdrops[0].start < mains[0].start
      && mains[0].start < footers[0].start,
    week,
    locale,
    "must keep header, backdrop, main, and footer in the active body tree and canonical order",
  );
  return {
    html: htmlElement,
    head,
    body,
    header: headers[0],
    backdrop: backdrops[0],
    main: mains[0],
    footer: footers[0],
  };
}

function assertArchiveNavigation(condition, week, locale, message) {
  if (!condition) throw new Error(`Now archive ${week} ${locale} navigation ${message}.`);
}

function validateArchiveCards({ main, week, locale, expectedCardCount }) {
  const cards = dom.elementsByTag(main, "article")
    .filter((node) => dom.hasClass(node, "now-card") && dom.hasClass(node, "now-card-this"));
  const visibleCards = cards.filter(dom.isActive);
  if (visibleCards.length !== expectedCardCount) {
    throw new Error(`Now archive ${week} ${locale} card count differs from canonical Now data.`);
  }

  for (const [index, card] of visibleCards.entries()) {
    const directElements = dom.directElements(card);
    const labels = directElements.filter((node) => node.tagName === "p" && dom.hasClass(node, "now-card-label"));
    const headings = directElements.filter((node) => node.tagName === "h2");
    const summaries = directElements.filter((node) => node.tagName === "p" && !dom.hasClass(node, "now-card-label"));
    const tagLists = directElements.filter((node) => node.tagName === "ul" && dom.hasClass(node, "now-tags"));
    const fields = [
      ["visible label", labels],
      ["heading", headings],
      ["summary", summaries],
    ];
    for (const [field, nodes] of fields) {
      if (nodes.length !== 1 || dom.semanticText(nodes[0]) === "") {
        throw new Error(`Now archive ${week} ${locale} card ${index + 1} must contain one non-empty ${field}.`);
      }
    }
    const tags = tagLists.length === 1
      ? dom.directElements(tagLists[0]).filter((node) => node.tagName === "li")
      : [];
    if (tagLists.length !== 1 || tags.length === 0 || tags.some((tag) => dom.semanticText(tag) === "")) {
      throw new Error(`Now archive ${week} ${locale} card ${index + 1} must contain a non-empty semantic tag list.`);
    }
  }
}

function publicMemoryStructureError(relativePath, field) {
  throw new Error(`Public memory validation failed: file=${relativePath} forbidden=${field}.`);
}

export function validatePublicMemoryDocument({ html, locale, expectedCount, relativePath }) {
  const tree = dom.parseActiveHtml(html);
  if (dom.elementsByTag(tree, "base").length > 0) publicMemoryStructureError(relativePath, "base");
  if (dom.elementsByTag(tree, "plaintext").length > 0) publicMemoryStructureError(relativePath, "plaintext");

  const indexes = dom.elementsByTag(tree, "section")
    .filter((node) => dom.hasClass(node, "memory-index"));
  if (indexes.length !== 1 || !dom.isActive(indexes[0])) {
    publicMemoryStructureError(relativePath, "memory-index-visible");
  }
  const [index] = indexes;
  const emptyStates = dom.elementsByTag(index, "p")
    .filter((node) => dom.hasClass(node, "memory-empty"));
  const cards = dom.elementsByTag(index, "article")
    .filter((node) => dom.hasClass(node, "memory-card"));

  if (expectedCount === 0) {
    const expectedText = label(
      locale,
      "No public memory snapshots have been approved yet.",
      "Henüz onaylanmış kamusal hafıza kaydı yok.",
    );
    if (emptyStates.length !== 1
      || !dom.isActive(emptyStates[0])
      || dom.semanticText(emptyStates[0]) !== expectedText
      || cards.length !== 0) {
      publicMemoryStructureError(relativePath, "memory-empty-visible");
    }
    return;
  }

  if (emptyStates.length !== 0 || cards.length !== expectedCount || cards.some((card) => !dom.isActive(card))) {
    publicMemoryStructureError(relativePath, "memory-card-count-visible");
  }
  for (const card of cards) {
    const direct = dom.directElements(card);
    const requiredText = [
      direct.filter((node) => node.tagName === "p" && dom.hasClass(node, "memory-card__type")),
      direct.filter((node) => node.tagName === "h2"),
      direct.filter((node) => node.tagName === "p" && dom.hasClass(node, "memory-card__summary")),
    ];
    if (requiredText.some((nodes) => nodes.length !== 1 || dom.semanticText(nodes[0]) === "")) {
      publicMemoryStructureError(relativePath, "memory-card-visible-content");
    }
    const dates = direct.filter((node) => node.tagName === "dl" && dom.hasClass(node, "memory-card__dates"));
    const times = dates.length === 1 ? dom.elementsByTag(dates[0], "time") : [];
    if (times.length !== 2 || times.some((time) => !dom.isActive(time) || dom.semanticText(time) === "")) {
      publicMemoryStructureError(relativePath, "memory-card-visible-dates");
    }
    const contentBlocks = direct.filter((node) => node.tagName === "div" && dom.hasClass(node, "memory-card__content"));
    const sourceSnapshots = direct.filter((node) => node.tagName === "a" && dom.hasClass(node, "memory-card__source"));
    const isPublishedRecord = contentBlocks.length > 0;
    if (isPublishedRecord) {
      if (contentBlocks.length !== 1 || !dom.isActive(contentBlocks[0]) || dom.semanticText(contentBlocks[0]) === "") {
        publicMemoryStructureError(relativePath, "memory-card-visible-content");
      }
      if (sourceSnapshots.length !== 0) publicMemoryStructureError(relativePath, "memory-card-private-source-boundary");
      for (const groupClass of ["memory-card__limitations", "memory-card__sources", "memory-card__entities"]) {
        const groups = direct.filter((node) => node.tagName === "section" && dom.hasClass(node, groupClass));
        if (groups.length !== 1 || !dom.isActive(groups[0]) || dom.semanticText(groups[0]) === "") {
          publicMemoryStructureError(relativePath, `${groupClass}-visible`);
        }
      }
    } else if (sourceSnapshots.length !== 1
      || !dom.isActive(sourceSnapshots[0])
      || dom.semanticText(sourceSnapshots[0]) === "") {
      publicMemoryStructureError(relativePath, "memory-card-visible-source");
    }

    const tagLists = direct.filter((node) => node.tagName === "ul" && dom.hasClass(node, "memory-card__tags"));
    for (const tagList of tagLists) {
      const tags = dom.directElements(tagList).filter((node) => node.tagName === "li");
      if (!dom.isActive(tagList) || tags.length === 0 || tags.some((tag) => dom.semanticText(tag) === "")) {
        publicMemoryStructureError(relativePath, "memory-card-visible-tags");
      }
    }
    for (const groupClass of ["memory-card__related", "memory-card__sources", "memory-card__evidence"]) {
      const groups = direct.filter((node) => node.tagName === "section" && dom.hasClass(node, groupClass));
      for (const group of groups) {
        const headings = dom.elementsByTag(group, "h3");
        const links = dom.elementsByTag(group, "a");
        if (!dom.isActive(group)
          || headings.length !== 1
          || dom.semanticText(headings[0]) === ""
          || links.length === 0
          || links.some((link) => dom.semanticText(link) === "")) {
          publicMemoryStructureError(relativePath, `${groupClass}-visible`);
        }
      }
    }
  }
}

function validateArchiveNavigation({ html, tree, skeleton, locale, week }) {
  const documentTree = tree ?? dom.parseActiveHtml(html);
  const documentSkeleton = skeleton ?? validateArchiveDocumentSkeleton({ tree: documentTree, week, locale });
  const root = locale === "tr" ? "/tr/" : "/";
  const currentPath = `${root}now/`;
  const { header, backdrop } = documentSkeleton;
  const headerClasses = dom.classTokens(header);
  assertArchiveNavigation(
    headerClasses.includes("site-header") && headerClasses.includes("site-header-page"),
    week,
    locale,
    "shared header classes differ",
  );

  const allToggles = dom.elementsByTag(documentTree, "button")
    .filter((node) => dom.hasAttribute(node, "data-nav-toggle"));
  const allDivs = dom.elementsByTag(documentTree, "div");
  const allPanels = allDivs.filter((node) => dom.hasAttribute(node, "data-nav-panel"));
  assertArchiveNavigation(
    allToggles.length === 1
      && allPanels.length === 1
      && allToggles[0].parent === header
      && allPanels[0].parent === header
      && backdrop.parent === header.parent,
    week,
    locale,
    "must contain exactly one header-scoped toggle and panel plus one backdrop",
  );
  const [toggle] = allToggles;
  const [panel] = allPanels;
  const expectedPanelId = `site-navigation-archive-${week}-${locale}`;
  const openLabel = label(locale, "Open menu", "Menüyü aç");
  const closeLabel = label(locale, "Close menu", "Menüyü kapat");
  assertArchiveNavigation(
    dom.hasClass(toggle, "nav-toggle")
      && dom.attribute(toggle, "type") === "button"
      && dom.attribute(toggle, "aria-expanded") === "false"
      && dom.attribute(toggle, "aria-controls") === expectedPanelId
      && dom.attribute(toggle, "aria-label") === openLabel
      && dom.attribute(toggle, "data-open-label") === openLabel
      && dom.attribute(toggle, "data-close-label") === closeLabel
      && dom.hasClass(panel, "nav-panel")
      && dom.attribute(panel, "id") === expectedPanelId
      && dom.hasClass(backdrop, "nav-backdrop")
      && dom.attribute(backdrop, "aria-hidden") === "true"
      && backdrop.children.length === 0
      && backdrop.start > header.end
      && html.slice(header.end, backdrop.start).trim() === "",
    week,
    locale,
    "toggle, panel, or backdrop linkage differs",
  );

  const allNavElements = dom.elementsByTag(documentTree, "nav");
  const navElements = dom.elementsByTag(panel, "nav");
  const primaryNavigation = navElements.filter((node) => dom.hasClass(node, "nav-links"));
  const languageNavigation = navElements.filter((node) => dom.hasClass(node, "language-switch"));
  const primaryLabel = label(locale, "Primary navigation", "Ana navigasyon");
  const languageLabel = label(locale, "Language selection", "Dil seçimi");
  assertArchiveNavigation(
    allNavElements.length === 2
      && navElements.length === 2
      && primaryNavigation.length === 1
      && languageNavigation.length === 1
      && primaryNavigation[0].parent === panel
      && dom.attribute(primaryNavigation[0], "aria-label") === primaryLabel
      && dom.attribute(languageNavigation[0], "aria-label") === languageLabel,
    week,
    locale,
    "accessible names or nav count differ",
  );

  const primaryLinks = dom.elementsByTag(primaryNavigation[0], "a")
    .filter((node) => dom.hasClass(node, "nav-links__primary-link"))
    .map((node) => ({
      href: dom.attribute(node, "href"),
      text: dom.directText(node),
      current: dom.attribute(node, "aria-current"),
    }));
  const expectedPrimaryLinks = [
    { href: root, text: label(locale, "Home", "Ana Sayfa"), current: null },
    { href: `${root}applications/`, text: label(locale, "Applications", "Uygulamalar"), current: null },
    { href: `${root}about/`, text: label(locale, "About", "Hakkımda"), current: null },
  ];
  assertArchiveNavigation(
    JSON.stringify(primaryLinks) === JSON.stringify(expectedPrimaryLinks),
    week,
    locale,
    "primary link set, order, or current Now state differs",
  );

  const secondaryLinks = dom.elementsByTag(primaryNavigation[0], "a")
    .filter((node) => dom.hasClass(node, "nav-links__secondary-link"));
  assertArchiveNavigation(
    secondaryLinks.length === 0,
    week,
    locale,
    "removed secondary Learning link remains",
  );

  const personalGroups = dom.elements(primaryNavigation[0]).filter((node) => dom.attribute(node, "data-nav-group") === "personal");
  const personalLinks = personalGroups.length === 1 ? dom.elementsByTag(personalGroups[0], "a") : [];
  assertArchiveNavigation(
    dom.elementsByTag(primaryNavigation[0], "a").length === 6
      && personalGroups.length === 1
      && dom.attribute(personalGroups[0], "aria-label") === label(locale, "Personal tools", "Kişisel araçlar")
      && JSON.stringify(personalLinks.map((node) => dom.attribute(node, "href"))) === JSON.stringify(["inf", "nxt", "stk"].map((code) => `https://${code}.aserdargun.com/`))
      && personalLinks.every((node) => dom.attribute(node, "target") === "_blank"),
    week, locale, "personal navigation links differ",
  );

  const languageLinks = dom.elementsByTag(languageNavigation[0], "a")
    .filter((node) => dom.hasAttribute(node, "data-language-link"))
    .map((node) => ({
      href: dom.attribute(node, "href"),
      lang: dom.attribute(node, "lang"),
      language: dom.attribute(node, "data-language-link"),
      accessibleName: dom.attribute(node, "aria-label"),
      current: dom.attribute(node, "aria-current"),
      text: dom.directText(node),
    }));
  const expectedLanguageLinks = [
    {
      href: `/tr/now/archive/${week}/`,
      lang: "tr",
      language: "tr",
      accessibleName: locale === "tr" ? "TR — Geçerli dil" : "TR — Türkçe sürüme geç",
      current: locale === "tr" ? "page" : null,
      text: "TR",
    },
    {
      href: `/now/archive/${week}/`,
      lang: "en",
      language: "en",
      accessibleName: locale === "en" ? "EN — Current language" : "EN — İngilizce sürüme geç",
      current: locale === "en" ? "page" : null,
      text: "EN",
    },
  ];
  assertArchiveNavigation(
    JSON.stringify(languageLinks) === JSON.stringify(expectedLanguageLinks),
    week,
    locale,
    "language link set, order, accessible name, or current state differs",
  );

  assertArchiveNavigation(
    dom.elementsByTag(header, "a").every((node) => !/^https?:/.test(dom.attribute(node, "href") ?? "") || personalLinks.includes(node)),
    week, locale, "unexpected external navigation destination",
  );

  const ids = dom.elements(documentTree, { includeTemplateContents: true })
    .filter((node) => dom.hasAttribute(node, "id"))
    .map((node) => dom.attribute(node, "id"));
  assertArchiveNavigation(new Set(ids).size === ids.length, week, locale, "document IDs are not unique");
}

export function validateNowArchivePair({
  week,
  expectedUpdatedAt,
  expectedCardCount,
  englishHtml,
  turkishHtml,
}) {
  if (!/^\d{4}-W\d{2}$/.test(week ?? "")) throw new Error("Now archive pair requires a canonical week.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(expectedUpdatedAt ?? "")) {
    throw new Error(`Now archive ${week} requires an expected update date.`);
  }
  if (!Number.isInteger(expectedCardCount) || expectedCardCount < 1) {
    throw new Error(`Now archive ${week} requires a positive canonical card count.`);
  }
  const urls = archiveUrls(week);
  const pages = [
    { locale: "en", html: englishHtml, currentPath: "/now/", backText: "Back to current Now" },
    { locale: "tr", html: turkishHtml, currentPath: "/tr/now/", backText: "Güncel Şimdi sayfasına dön" },
  ];

  for (const { locale, html, currentPath, backText } of pages) {
    if (typeof html !== "string" || html.trim() === "") throw new Error(`Now archive ${week} ${locale} index is missing.`);
    const tree = dom.parseActiveHtml(html);
    const skeleton = validateArchiveDocumentSkeleton({ tree, week, locale });
    if (dom.attribute(skeleton.html, "lang") !== locale
      || dom.attribute(skeleton.html, "data-locale") !== locale) {
      throw new Error(`Now archive ${week} ${locale} locale marker differs.`);
    }
    if (!dom.hasAttribute(skeleton.main, "data-updated-at")
      || dom.attribute(skeleton.main, "data-archive-week") !== week) {
      throw new Error(`Now archive ${week} ${locale} document week differs from its directory.`);
    }
    if (dom.attribute(skeleton.main, "data-updated-at") !== expectedUpdatedAt) {
      throw new Error(`Now archive ${week} ${locale} update date differs from the expected lastmod.`);
    }
    const linkElements = dom.elementsByTag(tree, "link");
    const canonicalLinks = linkElements
      .filter((node) => (dom.attribute(node, "rel") ?? "").toLowerCase().split(/\s+/).includes("canonical"));
    if (canonicalLinks.length !== 1
      || dom.attribute(canonicalLinks[0], "rel") !== "canonical"
      || dom.attribute(canonicalLinks[0], "href") !== urls[locale]
      || canonicalLinks[0].parent !== skeleton.head) {
      throw new Error(`Now archive ${week} ${locale} must contain exactly one expected canonical link.`);
    }
    const timeElements = dom.elementsByTag(tree, "time");
    const mainTimeElements = dom.elementsByTag(skeleton.main, "time");
    if (timeElements.length !== 1
      || !dom.sameNodes(timeElements, mainTimeElements)
      || dom.attribute(timeElements[0], "datetime") !== expectedUpdatedAt
      || dom.directText(timeElements[0]) !== expectedUpdatedAt) {
      throw new Error(`Now archive ${week} ${locale} must contain exactly one visible time matching the expected update date.`);
    }
    const alternateLinks = linkElements
      .filter((node) => (dom.attribute(node, "rel") ?? "").toLowerCase().split(/\s+/).includes("alternate"))
      .map((node) => ({
        inHead: node.parent === skeleton.head,
        rel: dom.attribute(node, "rel"),
        hreflang: dom.attribute(node, "hreflang"),
        href: dom.attribute(node, "href"),
      }));
    const expectedAlternateLinks = [
      { inHead: true, rel: "alternate", hreflang: "en", href: urls.en },
      { inHead: true, rel: "alternate", hreflang: "tr", href: urls.tr },
      { inHead: true, rel: "alternate", hreflang: "x-default", href: urls.en },
    ];
    if (JSON.stringify(alternateLinks) !== JSON.stringify(expectedAlternateLinks)) {
      throw new Error(`Now archive ${week} ${locale} hreflang set must be exact.`);
    }
    const backLinks = dom.elementsByTag(tree, "a")
      .filter((node) => dom.hasClass(node, "now-archive-back"));
    const mainBackLinks = dom.elementsByTag(skeleton.main, "a")
      .filter((node) => dom.hasClass(node, "now-archive-back"));
    if (backLinks.length !== 1
      || !dom.sameNodes(backLinks, mainBackLinks)
      || dom.attribute(backLinks[0], "href") !== currentPath
      || dom.directText(backLinks[0]) !== backText) {
      throw new Error(`Now archive ${week} ${locale} current-Now back link differs.`);
    }
    validateArchiveNavigation({ html, tree, skeleton, locale, week });
    validateArchiveCards({ main: skeleton.main, week, locale, expectedCardCount });
  }
  return { week, updatedAt: expectedUpdatedAt };
}

function regexEscape(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function readExpectedArchiveDates(rootDir, weeks) {
  if (weeks.length === 0) return new Map();
  const sitemap = await readFile(path.join(rootDir, "sitemap.xml"), "utf8");
  const dates = new Map();
  for (const week of weeks) {
    const urls = archiveUrls(week);
    const localeDates = Object.values(urls).map((url) => {
      const entry = sitemap.match(new RegExp(`<url>\\s*<loc>${regexEscape(url)}<\\/loc>[\\s\\S]*?<\\/url>`))?.[0] ?? "";
      const lastmods = Array.from(entry.matchAll(/<lastmod>(\d{4}-\d{2}-\d{2})<\/lastmod>/g), (match) => match[1]);
      if (lastmods.length !== 1) throw new Error(`Now archive ${week} sitemap lastmod is missing or duplicated: ${url}`);
      return lastmods[0];
    });
    if (localeDates[0] !== localeDates[1]) throw new Error(`Now archive ${week} sitemap lastmod pair differs.`);
    dates.set(week, localeDates[0]);
  }
  return dates;
}

export async function readArchiveLinks(rootDir, { expectedCardCount } = {}) {
  if (!Number.isInteger(expectedCardCount) || expectedCardCount < 1) {
    throw new Error("Archive discovery requires a positive canonical Now card count.");
  }
  const archiveRoots = {
    en: path.join(rootDir, "now", "archive"),
    tr: path.join(rootDir, "tr", "now", "archive"),
  };
  const listWeeks = async (archiveRoot) => {
    try {
      const entries = await readdir(archiveRoot, { withFileTypes: true });
      return entries
        .filter((entry) => entry.isDirectory() && /^\d{4}-W\d{2}$/.test(entry.name))
        .map((entry) => entry.name)
        .sort();
    } catch (error) {
      if (error.code === "ENOENT") return [];
      throw error;
    }
  };
  const [englishWeeks, turkishWeeks] = await Promise.all([
    listWeeks(archiveRoots.en),
    listWeeks(archiveRoots.tr),
  ]);
  if (JSON.stringify(englishWeeks) !== JSON.stringify(turkishWeeks)) {
    throw new Error("Now archives must exist as complete English/Turkish pairs.");
  }
  const expectedDates = await readExpectedArchiveDates(rootDir, englishWeeks);
  return Promise.all(englishWeeks.map(async (week) => {
    let english;
    let turkish;
    try {
      [english, turkish] = await Promise.all([
        readFile(path.join(archiveRoots.en, week, "index.html"), "utf8"),
        readFile(path.join(archiveRoots.tr, week, "index.html"), "utf8"),
      ]);
    } catch (error) {
      throw new Error(`Now archive ${week} localized index is missing: ${error.message}`);
    }
    return validateNowArchivePair({
      week,
      expectedUpdatedAt: expectedDates.get(week),
      expectedCardCount,
      englishHtml: english,
      turkishHtml: turkish,
    });
  }));
}
