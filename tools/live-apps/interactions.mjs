import { expect } from "@playwright/test";

// Each action has a specific observable result. A changing clock, URL or
// animation on its own must not make a broken control pass.
const name = (tr, en) => lang => lang === "tr" ? tr : en;
const button = label => page => page.getByRole("button", {
  name: label, exact: typeof label === "string",
}).first();

function activate(tr, en, attribute = "aria-pressed", selected = "true") {
  return async (page, lang) => {
    const control = button(name(tr, en)(lang))(page);
    await expect(control).toBeVisible();
    await expect(control).not.toHaveAttribute(attribute, selected);
    await control.click();
    await expect(control).toHaveAttribute(attribute, selected);
  };
}

const section = (tr, en) => activate(tr, en, "aria-current", "page");
const compare = section("Karşılaştırma", "Comparison");
const reveal = toggle("Yanıtı göster", "Reveal answer", "Yanıtı gizle", "Hide answer");

function toggle(tr, en, nextTr, nextEn) {
  return async (page, lang) => {
    await button(name(tr, en)(lang))(page).click();
    await expect(button(name(nextTr, nextEn)(lang))(page)).toBeVisible();
  };
}

function lesson(tr, en, title) {
  return async (page, lang) => {
    await button(name(tr, en)(lang))(page).click();
    await expect(page.getByRole("heading", { name: title }).first()).toBeVisible();
    const dialog = page.locator("dialog[open]");
    if (await dialog.count()) {
      await page.keyboard.press("Escape");
      await expect(dialog).toHaveCount(0);
    }
  };
}

function route(path) {
  return async (page, lang) => {
    const href = path.replace(":lang", lang);
    await page.locator('a[href="' + href + '"]:visible').first().click();
    await expect(page).toHaveURL(url => url.pathname.replace(/\/$/, "") === href.replace(/\/$/, ""));
    await expect(page.getByRole("heading").first()).toBeVisible();
  };
}

function anchor(id) {
  return async page => {
    await page.locator('a[href="#' + id + '"]:visible').first().click();
    await expect(page).toHaveURL(url => url.hash === "#" + id);
    await expect(page.locator("#" + id)).toBeInViewport();
  };
}

export const actions = {
  adp: section("Bellek", "Memory"),
  agr: async page => {
    const roster = page.getByRole("tab", { name: /^(Kadro|Roster)\b/ });
    await roster.click();
    await expect(roster).toHaveAttribute("aria-selected", "true");
  },
  aia: activate("Bağlam penceresi", "Context window"),
  ant: anchor("learning"),
  aos: route("/aos/:lang/architecture/"),
  arl: lesson("Öğren", "Learn", /Ajan Çalışma Zamanı 101|Agent Runtime 101/i),
  bee: lesson("Deneyler", "Experiments", /Deneyler|Experiments/i),
  bld: async (page, lang) => {
    await page.locator('header a[href="#minutes"]').click();
    await button(name("Sınırı dene", "Try the limit")(lang))(page).click();
    await expect(page.locator(".ticket")).toHaveAttribute("data-open", "false");
    await button("<= 30")(page).click();
    await expect(page.locator(".explanation")).toHaveAttribute("data-verdict", "failed");
    await expect(page.locator(".source pre")).toContainText("assert valid(30) == false");
  },
  aud: async (page, lang) => {
    const bar = page.locator("aserdargun-nav");
    await bar.locator("button").click();
    for (const term of ["AUD", "ses zekası", "machine sound", "STT", "titreşim"]) {
      await bar.getByRole("searchbox").fill(term);
      await expect(bar.locator('.list a[href="/aud/?lang=' + lang + '"]')).toBeVisible();
    }
    await bar.getByRole("searchbox").press("Escape");
    await button(name("Gürültülü", "Noisy")(lang))(page).click();
    await page.locator(".play:visible").click();
    await expect.poll(() => page.locator("audio").evaluate(audio => audio.currentTime)).toBeGreaterThan(0.1);
    await button("P-110")(page).click();
    await expect(page.locator(".transcripts .active")).toContainText("1500");
    await page.locator("#tab-pump").click();
    await expect(page.locator(".trace:visible")).toHaveCount(3);
    await button(name("Sabit", "Steady")(lang))(page).click();
    await button(name("Havalı alet", "Air tool")(lang))(page).click();
    await expect(page.locator(".scores .bad:visible")).toHaveText(name("Yanlış alarm", "False alarm")(lang));
  },
  cld: anchor("kur-deneyi"),
  cpu: lesson("Derslerle öğren", "Learn with lessons", /Bitlerden sayılara|From bits to numbers/i),
  ctx: anchor("method-comparison"),
  cul: compare,
  cvl: activate("02 Süzme", "02 Filtering"),
  dcl: activate("1 yıl", "1 year"),
  dpl: compare,
  dtr: section("Deney karşılaştırması", "Experiment comparison"),
  eng: anchor("curriculum"),
  evl: anchor("patterns"),
  gex: async (page, lang) => {
    // The diagram adds controls while loading. Resolve by name at click time.
    await button(name("SM’nin içine gir", "Explore inside an SM")(lang))(page).click();
    await expect(page).toHaveURL(url => url.pathname === "/gex/sm");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  },
  gpu: async page => {
    await page.getByTestId("atlas-start").click();
    await expect(page.getByRole("heading", { name: /CPU (ile|vs) GPU/i }).first()).toBeVisible();
  },
  hex: activate("02 Yapı", "02 Structure"),
  hns: async (page, lang) => {
    if (page.viewportSize().width < 500) await button(name("Menü", "Menu")(lang))(page).click();
    await route("/hns/:lang/radar")(page, lang);
  },
  ilm: lesson("Ayarlar", "Settings", /Ayarlar|Settings/i),
  itl: (page, lang) => route(lang === "tr" ? "/itl/tr/architecture/" : "/itl/architecture/")(page, lang),
  jpa: toggle("Maskeyi kaldır", "Remove mask", "Maskeyi geri koy", "Restore mask"),
  lcl: route("/lcl/:lang/models"),
  llm: route("/llm/:lang/learn"),
  lha: async (page, lang) => {
    const bar = page.locator("aserdargun-nav");
    await bar.locator("button").click();
    for (const term of ["LHA", "vardiya", "uzun süreli görev", "long horizon", "shift handover"]) {
      await bar.getByRole("searchbox").fill(term);
      await expect(bar.locator('.list a[href="/lha/?lang=' + lang + '"]')).toBeVisible();
    }
    await bar.getByRole("searchbox").press("Escape");
    for (const choice of ["record", "ledger", "restore", "registry", "current", "review"]) {
      await page.locator('input[value="' + choice + '"]').check();
      await page.locator("button[type=submit]").click();
    }
    await expect(page.locator("[data-result=stale] td")).toHaveText(["0", "2", "0"]);
    await expect(page.locator("[data-result=resumed] td")).toHaveText(["1", "0", "1"]);
    await page.locator(".pick select").selectOption("1");
    await expect(page.locator("[data-event=register]")).toHaveCount(2);
  },
  mem: compare,
  pdt: activate("Kesit", "Cutaway"),
  pol: async (page, lang) => {
    await expect(page.locator('footer a[href*="/bld/"]')).toHaveAttribute("href", `https://aserdargun.com/bld/?lang=${lang}`);
    await page.locator('a[href="#/about"]:visible').first().click();
    await expect(page.locator(".tool-list a")).toHaveCount(16);
    await expect(page.locator(".verification-total strong")).toHaveText("208 + 672 = 880");
    await expect(page.locator(".tool-list .badge.ok").filter({ hasText: "13/13" })).toHaveCount(16);
    await page.locator('.tool-list [href="#/language/datalog"]').click();
    await expect(page.locator("article.snippet .badge.ok")).toHaveCount(13);
    await expect(page.locator("article.snippet.na, article.snippet .partial")).toHaveCount(0);
    await expect(page.locator("#s-concurrency-datalog .runrow code")).toContainText("WORKER=2");
    await expect(page.locator("#s-concurrency-datalog .expect pre")).toContainText("total=10");
    await expect(page.locator("#s-sorting-datalog .expect pre")).toContainText("rank.csv");
    const cases = page.locator("#s-collections-datalog details.variants");
    await cases.locator("summary").click();
    await expect(cases.locator(".variant")).toHaveCount(4);
    const empty = cases.locator(".variant").last();
    await expect(empty.locator("code")).toHaveText("[]");
    await expect(empty.locator("pre")).toContainText("largest.csv");
    await expect(empty.locator("pre")).toContainText(lang === "tr" ? "(satır yok)" : "(no rows)");
    await page.locator('a[href="#/about"]:visible').first().click();
    await expect(page.locator('main a[href*="/bld/"]')).toHaveAttribute("href", `https://aserdargun.com/bld/?lang=${lang}#ownership`);
    await page.locator('a[href="#/scope"]:visible').first().click();
    for (const name of ["programming-languages", "cs-coverage-assessment"]) {
      const file = name + (lang === "tr" ? ".tr.md" : ".md");
      await expect(page.locator('main a[href="' + file + '"]')).toBeVisible();
      const response = await page.request.get(new URL(file, page.url()).href);
      expect(response.ok()).toBe(true);
      expect((await response.text()).startsWith("# ")).toBe(true);
    }
    await page.locator('a[href="#/tasks"]:visible').first().click();
    await expect(page.getByRole("heading", { name: name("Görevler", "Tasks")(lang), exact: true })).toBeVisible();
    await page.locator('a[href="#/compare"]:visible').first().click();
    const table = page.locator(".axes-table");
    await expect(table.locator("tbody tr")).toHaveCount(12);
    await expect(table.locator("td")).toHaveCount(24);
    await expect(table).toContainText(lang === "tr" ? "duck typing" : "duck-typed");
    await page.locator('select[data-slot="2"]').selectOption("go");
    await expect(table.locator("td")).toHaveCount(36);
    await page.locator('select[data-slot="0"]').selectOption("blood");
    await expect(page.locator('.compare-task .snippet[id$="-blood"] .badge.ok')).toHaveCount(13);
    await page.locator('select[data-act="compare-task"]').selectOption("concurrency");
    await expect(page.locator(".compare-task")).toHaveCount(1);
    await expect(page.locator("#s-concurrency-blood .code")).toContainText("std.tasks.Task.join_ok");
    await expect(page.locator("#s-concurrency-blood .expect pre")).toHaveText("total=10");
    await expect(page).toHaveURL(/#\/compare\?langs=blood,rust,go&task=concurrency$/);
    if (page.viewportSize().width <= 720) {
      await expect(table.locator(".axis-language:visible")).toHaveCount(36);
      await expect.poll(() => table.evaluate(element =>
        element.parentElement.scrollWidth - element.parentElement.clientWidth)).toBeLessThanOrEqual(1);
    }
  },
  prh: reveal,
  rsi: reveal,
  rlv: async (page, lang) => {
    await page.locator('header a[href="#rewards"]').click();
    const first = page.locator(".scores tbody tr").first();
    const score = rule => first.locator(".score-" + rule + " strong");
    await expect(score("b")).toHaveText(name("47,05", "47.05")(lang));
    await page.locator("#support").click();
    await expect(score("a")).toHaveText(name("97,27", "97.27")(lang));
    await expect(score("b")).toHaveText(name("99,05", "99.05")(lang));
  },
  dgm: async (page) => {
    await page.locator('header a[href="#maze"]').click();
    const score = page.locator(".lab-block > div:first-child .readout strong");
    await expect(score).toHaveText("2 / 6");
    await page.locator(".versions button").filter({ hasText: /^E/ }).click();
    await expect(score).toHaveText("5 / 6");
  },
  rtx: lesson("02 Grace CPU", "02 Grace CPU", /Yirmi çekirdek|Twenty cores/i),
  sec: route("/sec/:lang/threats"),
  swi: route("/swi/:lang/atlas/"),
  vla: async (page, lang) => {
    const nav = page.locator("aserdargun-nav");
    await nav.locator("button").click();
    const query = nav.getByRole("searchbox");
    for (const term of ["VLA", "vision language action", "görme dil eylem", "manometre", "sanal robot"]) {
      await query.fill(term);
      await expect(nav.locator('.list a[href="/vla/?lang=' + lang + '"]')).toBeVisible();
      if (term === "VLA") await expect(nav.locator(".list a:visible")).toHaveCount(1);
    }
    await query.press("Escape");
    await page.getByRole("switch").click();
    const next = page.locator(".console .primary");
    await next.click();
    await expect(page.locator(".viewer .camera")).toHaveAttribute("data-camera", "side");
    await next.click();
    await next.click();
    await expect(page.locator(".viewer .camera")).toHaveAttribute("data-focus", "B");
    await next.click();
    await next.click();
    await expect(page.locator("[data-run=you] td")).toHaveText(lang === "tr"
      ? ["B · doğru", "2,8 bar · doğru", "1", "1"]
      : ["B · correct", "2.8 bar · correct", "1", "1"]);
  },
  tsf: async (page, lang) => {
    const nav = page.locator("aserdargun-nav");
    await nav.locator("button").click();
    const query = nav.getByRole("searchbox");
    for (const term of ["P-101", "Chronos", "TimesFM", "Moirai", "zaman serisi", "time series"]) {
      await query.fill(term);
      await expect(nav.locator('.list a[href^="/tsf/"]')).toBeVisible();
    }
    await query.press("Escape");
    await expect(nav.locator(".list")).toBeHidden();
    const result = page.locator("[data-best]");
    await expect(result).toHaveAttribute("data-best", "last");
    await expect(page.locator("[data-method]")).toHaveCount(5);
    await expect(page.locator(".bars b")).toHaveText(["100 / 100", "0 / 100", "1 / 100", "32 / 100"]);
    await page.locator("[data-scope=models]").click();
    await expect(result).toHaveAttribute("data-best", "moirai");
    await expect(page.locator(".bars b")).toHaveText(["100 / 100", "0 / 100", "1 / 100", "27 / 100"]);
    await page.locator("[data-method=timesfm] .show-win").click();
    await expect(result).toHaveAttribute("data-best", "timesfm");
    await page.locator("#seed").selectOption("1");
    await button(name("Süreç debisi", "Process flow")(lang))(page).click();
    await expect(result).toHaveAttribute("data-best", "chronos");
    await page.locator("[data-scope=original]").click();
    await expect(result).toHaveAttribute("data-best", "twin");
    await expect(page.locator(".bars b")).toHaveText(["100 / 100", "0 / 100", "1 / 100", "22 / 100"]);
    await page.locator("[data-scenario=mismatch]").click();
    await page.locator(".example").click();
    await expect(page.locator("#seed")).toHaveValue("45");
  },
  dlm: async (page, lang) => {
    const bar = page.locator("aserdargun-nav");
    await bar.locator("button").click();
    for (const query of ["DLM", "difüzyon dil modelleri", "diffusion language models", "remasking"]) {
      await bar.getByRole("searchbox").fill(query);
      await expect(bar.locator('.list a[href="/dlm/?lang=' + lang + '"]')).toBeVisible();
    }
    await bar.getByRole("searchbox").press("Escape");
    const diffusion = page.locator(".diffusion");
    await page.locator("#next").click();
    await expect(diffusion).toHaveAttribute("data-status", "mixed");
    await expect(diffusion.locator('[data-count="conflicts"]')).toHaveText("1");
    await page.locator("#compare").click();
    await expect(diffusion).toHaveAttribute("data-status", "supported");
    await expect(diffusion.locator('[data-count="steps"]')).toHaveText("2");
    await expect(diffusion.locator('[data-slot="unit"] strong')).toHaveText("m³/h");
  },
  tfl: activate("Bellek", "Memory"),
  usl: route("/usl/:lang/labs/"),
  vis: activate("Tekrar", "Review"),
  wfm: activate("Görsel-dil modeli", "Vision-Language Model"),
  wml: async (page, lang) => {
    await button(name("Dünya Modeli 101", "World Model 101")(lang))(page).click();
    await expect(page.locator(".guided-progress")).toHaveText("01/10");
    await expect(page.locator(".guided-copy p")).not.toBeEmpty();
  },
};
