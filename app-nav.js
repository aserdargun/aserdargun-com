import { directory } from "./app-directory.js";

// Keep bookmarks, search filters and anchors. Language paths have three shapes:
// query parameters, paired prefixes and a default language at the app root.
export function switchUrl(code, locale, current) {
  const { entry } = directory[code];
  const next = new URL(current);
  const base = "/" + code;
  if (code !== "gpu" && entry[locale].includes("?lang=")) {
    next.searchParams.set("lang", locale);
  } else {
    const localized = Object.values(entry).map(path => path.split("?")[0]).filter(path => path !== "/");
    const prefix = localized.find(part => next.pathname.startsWith(base + part) ||
      next.pathname === base + part.slice(0, -1)) ?? "/";
    const rest = next.pathname.slice(base.length);
    const tail = rest.startsWith(prefix) ? rest.slice(prefix.length)
      : rest === prefix.slice(0, -1) ? "" : rest.replace(/^\//, "");
    next.pathname = base + entry[locale].split("?")[0] + tail;
    if (code === "gpu" && locale === "tr") next.searchParams.set("lang", locale);
    else next.searchParams.delete("lang");
  }
  return next.pathname + next.search + next.hash;
}

const words = {
  tr: ["Ana sayfaya dön", "Uygulamalar", "Uygulama ara", "Uygulama bulunamadı", "Dil", "Türkçe", "İngilizce"],
  en: ["Back to home", "Applications", "Search applications", "No applications found", "Language", "Turkish", "English"],
};

// Several labs keep unsaved experiments in React state. Reuse their existing
// language action when present, while retaining a real URL for new tabs.
function switchInPlace(code, locale) {
  const select = document.querySelector("label.lang select");
  if (select && [...select.options].some(option => option.value === locale)) {
    select.value = locale;
    select.dispatchEvent(new Event("change", { bubbles: true }));
    return true;
  }
  const toggle = document.querySelector("button.language, button.locale, button.aia-language");
  const choices = document.querySelectorAll(
    ":is(.lang-switch,.language-switch,.locale-switch,.ag-locale,.languages,.language,.locale,.atlas-locale) > button",
  );
  const button = toggle ?? [...choices].find(item => item.textContent.trim().toLowerCase() === locale);
  if (!button || button.disabled || (code !== "gpu" && !directory[code].entry[locale].includes("?lang="))) return false;
  button.click();
  return true;
}

function setup(code) {
  const app = directory[code];
  const bar = document.createElement("aserdargun-nav");
  const root = bar.attachShadow({ mode: "open" });
  // Only fixed markup is parsed. Titles, links and search results are set with
  // DOM properties below. App styles and document-wide shortcuts stay outside.
  root.innerHTML = `
    <link rel="stylesheet" href="/app-nav.css">
    <nav hidden>
      <a class="home"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H4m7-7-7 7 7 7"/></svg>aserdargun.com</a>
      <div class="identity"><img width="28" height="28" alt=""><strong></strong><span></span></div>
      <button type="button" popovertarget="apps" aria-controls="apps" aria-expanded="false">
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h7v7H3Zm11 0h7v7h-7ZM3 14h7v7H3Zm11 0h7v7h-7Z"/></svg>
        <span></span>
      </button>
      <div class="locale" role="group"><a lang="tr" hreflang="tr">TR</a><a lang="en" hreflang="en">EN</a></div>
      <div popover id="apps">
        <label><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
        <input type="search" autocomplete="off" autofocus></label>
        <div class="list"></div>
        <p role="status" hidden></p>
      </div>
    </nav>`;
  const find = selector => root.querySelector(selector);
  // The host reserves the bar's space. Shadow styles don't block first paint,
  // so reveal the controls together, with native links if the CSS fails.
  const showNavigation = () => { find("nav").hidden = false; };
  find("link").addEventListener("load", showNavigation, { once: true });
  find("link").addEventListener("error", showNavigation, { once: true });
  const home = find(".home");
  const opener = find("button");
  const panel = find("#apps");
  const nativePopover = typeof panel.showPopover === "function";
  const isOpen = () => nativePopover ? panel.matches(":popover-open") : !panel.hidden;
  function close() {
    if (nativePopover) panel.hidePopover();
    else {
      panel.hidden = true;
      opener.setAttribute("aria-expanded", "false");
    }
  }
  const input = find("input");
  const list = find(".list");
  const fallback = find("p");
  const icon = id => "/icons/apps/" + id + ".svg";
  // Next can insert its own metadata again during hydration or client routing.
  // Keep one vector favicon and one touch icon, including on deep links.
  const icons = { icon: icon(code), "apple-touch-icon": icon(code).replace(".svg", ".png") };
  function syncIcons() {
    for (const [rel, href] of Object.entries(icons)) {
      let current;
      for (const element of document.head.querySelectorAll('link[rel="' + rel + '"]')) {
        if (!current && element.getAttribute("href") === href) current = element;
        else element.removeAttribute("rel"); // Keep React-owned nodes attached for unmount.
      }
      if (!current) {
        const link = document.createElement("link");
        link.rel = rel;
        link.href = href;
        document.head.append(link);
      }
    }
  }
  syncIcons();
  new MutationObserver(syncIcons).observe(document.head, { childList: true });
  find(".identity img").src = icon(code);
  find(".identity strong").textContent = code.toUpperCase();
  const fold = value => value.toLowerCase().normalize("NFD").replace(/\p{Mark}/gu, "").replaceAll("ı", "i");
  let language;

  function filter() {
    const value = fold(input.value.trim());
    for (const link of list.children) link.hidden = !link.dataset.search.includes(value);
    fallback.hidden = Boolean(find(".list a:not([hidden])"));
    list.scrollTop = 0;
  }
  function populate() {
    const ids = Object.keys(directory).sort((a, b) =>
      Number(b === code) - Number(a === code) || a.localeCompare(b));
    list.replaceChildren();
    for (const id of ids) {
      const { title, entry, searchTerms = [] } = directory[id];
      const link = document.createElement("a");
      link.href = "/" + id + entry[language];
      if (id === code) link.setAttribute("aria-current", "page");
      link.dataset.search = fold([id, title.en, title.tr, ...searchTerms].join(" "));
      link.innerHTML = '<img width="34" height="34" alt=""><span><strong></strong><span></span></span><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg>';
      link.querySelector("img").src = icon(id);
      link.querySelector("strong").textContent = id.toUpperCase();
      link.querySelector("span span").textContent = title[language].replace(/^[A-Z]{3} — /, "");
      list.append(link);
    }
    input.value = "";
    filter();
  }
  function refresh() {
    const locale = document.documentElement.lang.startsWith("tr") ? "tr" : "en";
    const [back, apps, search, empty, label, tr, en] = words[locale];
    bar.lang = locale;
    home.href = locale === "tr" ? "/tr/" : "/";
    home.setAttribute("aria-label", back + " · aserdargun.com");
    find("nav").setAttribute("aria-label", "aserdargun.com");
    find(".identity span").textContent = app.title[locale].replace(/^[A-Z]{3} — /, "");
    find("button span").textContent = apps;
    opener.setAttribute("aria-label", apps);
    find(".locale").setAttribute("aria-label", label);
    for (const link of root.querySelectorAll("[hreflang]")) {
      link.setAttribute("aria-label", link.textContent + " · " + (link.lang === "tr" ? tr : en));
      // WFM translates entity slugs as well as the locale prefix.
      const counterpart = code === "wfm" && document.querySelector('a.locale-switch[lang="' + link.lang + '"]');
      if (counterpart) {
        const target = new URL(counterpart.href);
        target.search = location.search;
        target.hash = location.hash;
        link.href = target.href;
      } else link.href = switchUrl(code, link.lang, location.href);
      if (link.lang === locale) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    }
    input.placeholder = search;
    input.setAttribute("aria-label", search);
    fallback.textContent = empty;
    if (language !== locale) {
      language = locale;
      if (isOpen()) populate();
    }
  }

  if (!nativePopover) {
    panel.hidden = true;
    opener.addEventListener("click", () => {
      if (isOpen()) return close();
      populate();
      panel.hidden = false;
      opener.setAttribute("aria-expanded", "true");
      input.focus({ preventScroll: true });
    });
    document.addEventListener("pointerdown", event => {
      if (isOpen() && !event.composedPath().includes(bar)) close();
    });
  }
  panel.addEventListener("beforetoggle", event => {
    const open = event.newState === "open";
    opener.setAttribute("aria-expanded", String(open));
    if (open) populate();
  });
  panel.addEventListener("toggle", () => {
    if (isOpen()) input.focus({ preventScroll: true });
  });
  panel.addEventListener("focusout", event => {
    if (event.relatedTarget && event.relatedTarget !== opener && !panel.contains(event.relatedTarget)) close();
  });
  input.addEventListener("input", filter);
  bar.addEventListener("keydown", event => {
    event.stopPropagation();
    if (event.key === "Escape" && isOpen()) {
      event.preventDefault();
      close();
      opener.focus({ preventScroll: true });
    }
    if (event.key === "Enter" && root.activeElement === input) find(".list a:not([hidden])")?.click();
    if (event.key === "ArrowDown" && root.activeElement === input) find(".list a:not([hidden])")?.focus();
  });
  find(".locale").addEventListener("click", event => {
    // Routers can replace history without dispatching popstate.
    refresh();
    const link = event.target.closest("a");
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (link.lang === language || switchInPlace(code, link.lang)) event.preventDefault();
  });
  // Some native switches update the view and lang attribute only. Keep
  // the shareable URL consistent without reloading a running experiment.
  function syncLanguage() {
    const next = new URL(location.href);
    const locale = document.documentElement.lang.split("-")[0];
    if (["en", "tr"].includes(locale) && app.entry[locale].includes("?lang=") &&
        next.searchParams.has("lang") && next.searchParams.get("lang") !== locale) {
      next.searchParams.set("lang", locale);
      history.replaceState(history.state, "", next);
    }
    refresh();
  }
  find(".locale").addEventListener("focusin", refresh);
  find(".locale").addEventListener("pointerenter", refresh);
  window.addEventListener("hashchange", refresh);
  window.addEventListener("popstate", refresh);
  new MutationObserver(syncLanguage).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  refresh();
  document.body.prepend(bar);
}

if (typeof document !== "undefined") {
  const code = document.querySelector("script[data-application]")?.dataset.application;
  if (Object.hasOwn(directory, code) && !document.querySelector("aserdargun-nav")) setup(code);
}
