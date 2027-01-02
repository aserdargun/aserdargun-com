import { applicationUrl } from "./application-links.mjs";
import { applicationOwnership } from "./application-hierarchy.mjs";
import { arrow } from "./profile.mjs";
import { escapeHtml, label } from "./site-markup.mjs";

// Topics and suggested reading orders are editorial. Ownership and actual
// learning links come from the catalog, never from proximity on this map.
const branches = [
  {
    id: "compute", name: ["Computing", "Hesaplama"],
    apps: ["cpu", "gpu", "rtx", "pol", "bld", "gex"],
    question: ["How does GPU execution affect token delivery?", "GPU’da yürütme token akışını nasıl etkiler?"],
    trail: ["gpu", "gex", "tfl"],
    icon: '<rect x="10" y="10" width="28" height="28" rx="3"/><path d="M15 4v6m6-6v6m6-6v6m6-6v6M15 38v6m6-6v6m6-6v6m6-6v6M4 15h6m-6 6h6m-6 6h6m-6 6h6m28-18h6m-6 6h6m-6 6h6m-6 6h6"/>',
  },
  {
    id: "vision", name: ["Vision & world models", "Görü ve dünya modelleri"],
    apps: ["vis", "cvl", "wfm", "wml", "jpa", "prh"],
    question: ["Can a model predict the missing part of an image?", "Model, görüntünün eksik kısmını tahmin edebilir mi?"],
    trail: ["vis", "wfm", "jpa"],
    icon: '<path d="M2 24Q24 -2 46 24Q24 50 2 24Z"/><circle cx="24" cy="24" r="7.5"/>',
  },
  {
    id: "language", name: ["Language models", "Dil modelleri"],
    apps: ["llm", "tfl", "dlm", "usl", "adp", "rlv"],
    question: ["How much memory does fine-tuning take?", "İnce ayar için ne kadar bellek gerekir?"],
    trail: ["llm", "usl", "adp"],
    icon: '<path d="m24 4 21 10-21 10L3 14Z M4 24l20 10 20-10M4 34l20 10 20-10"/>',
  },
  {
    id: "swarm", name: ["Swarm intelligence", "Sürü zekâsı"],
    apps: ["swi", "ant", "bee"],
    question: ["How do ants and bees share a discovery?", "Karıncalar ve arılar buldukları kaynağı nasıl haber verir?"],
    trail: ["swi", "ant", "bee"],
    icon: '<path d="m24 2 9.5 5.5v11L24 24l-9.5-5.5v-11Zm0 22v11l-9.5 5.5L5 35V24l9.5-5.5m19 0L43 24v11l-9.5 5.5L24 35"/>',
  },
  {
    id: "twins", name: ["Twins & robotics", "İkizler ve robotik"],
    apps: ["itl", "pdt", "dtr", "tsf", "aud", "eng", "vla", "hex"],
    question: ["Does a lower sensor reading always mean less pump flow?", "Sensör daha düşük bir değer gösterirse pompanın debisi de düşmüş müdür?"],
    trail: ["pdt", "dtr", "tsf"],
    icon: '<path d="m3 18 14-8 14 8v17l-14 8-14-8Zm0 0 14 8 14-8M17 26v17m0-33 14-8 14 8v17l-14 8m0-17 14-8"/>',
  },
  {
    id: "agents", name: ["Agent systems", "Ajan sistemleri"],
    apps: ["hns", "arl", "dpl", "lha", "cul", "agr", "aos", "rsi", "dgm"],
    question: ["When should an agent stop and ask for approval?", "Ajan ne zaman durup onay istemeli?"],
    trail: ["hns", "arl", "dpl"],
    icon: '<circle cx="24" cy="9" r="6.5"/><path d="M24 16v19M7 35v-6l17-10 17 10v6"/><circle cx="7" cy="39" r="4.5"/><circle cx="24" cy="39" r="4.5"/><circle cx="41" cy="39" r="4.5"/>',
  },
  {
    id: "trust", name: ["Context & trust", "Bağlam ve güven"],
    apps: ["ctx", "mem", "sec", "evl"],
    question: ["Can an agent still trust an old record?", "Ajan eski bir kayda hâlâ güvenebilir mi?"],
    trail: ["ctx", "mem", "evl"],
    icon: '<path d="M24 3Q15 9 6 10v11q0 14 18 24 18-10 18-24V10Q33 9 24 3ZM15 23l6 6 12-12"/>',
  },
  {
    id: "deploy", name: ["Deployment", "Dağıtım"],
    apps: ["lcl", "cld", "dcl"],
    question: ["Should the model run on site or in the cloud?", "Model tesiste mi çalışmalı, bulutta mı?"],
    trail: ["lcl", "cld", "dcl"],
    icon: '<path d="M13 38a10.5 10.5 0 0 1-1.5-20.9A13 13 0 0 1 36.7 19a9.5 9.5 0 0 1-.2 19Z"/>',
  },
];

// Compact labels fit next to the permanent application codes. The full title
// stays on the link, including on touch screens and for assistive technology.
const names = {
  aia: ["AI ecosystem atlas", "Yapay zekâ atlası"],
  cpu: ["Processor", "İşlemci"], gpu: ["Kernels", "Çekirdekler"], rtx: ["N1X 128 GB", "N1X 128 GB"],
  bld: ["Blood language", "Blood dili"],
  pol: ["Programming", "Programlama"], gex: ["GPU execution", "GPU yürütme"],
  vis: ["Vision", "Görü"], cvl: ["Vision lab", "Görü labı"], wfm: ["World models", "Dünya modeli"],
  wml: ["Prediction", "Tahmin"], jpa: ["JEPA lab", "JEPA labı"], prh: ["Representation", "Temsil"],
  llm: ["Serving", "Model sunumu"], tfl: ["Token flow", "Token akışı"], dlm: ["Diffusion", "Difüzyon"],
  usl: ["Fine-tuning", "İnce ayar"], adp: ["Adaptation", "Uyarlama"], rlv: ["RLVR rewards", "RLVR ödülleri"],
  swi: ["Swarms", "Sürüler"], ant: ["Ant colony", "Karıncalar"], bee: ["Honey bees", "Bal arıları"],
  itl: ["Digital twins", "Dijital ikiz"], pdt: ["P-101 pump", "P-101 pompa"], dtr: ["Digital triplet", "Dijital üçüz"],
  tsf: ["Time series", "Zaman serisi"], aud: ["Sound & speech", "Ses ve konuşma"],
  eng: ["Humanoids", "İnsansı robot"], vla: ["Virtual robot", "Sanal robot"], hex: ["3D explorer", "3B keşif"],
  hns: ["Harness", "Ajan altyapısı"], arl: ["Agent runtime", "Ajan yürütme"], dpl: ["Decisions", "Karar düzlemi"],
  cul: ["Computer use", "Ekran kullanımı"], agr: ["Agora", "Agora"], aos: ["Agent OS", "İşletim sistemi"],
  rsi: ["Self-improvement", "Öz iyileştirme"],
  dgm: ["Darwin Gödel", "Darwin Gödel"],
  lha: ["Shift handover", "Vardiya devri"],
  ctx: ["Context", "Bağlam"], mem: ["Memory", "Bellek"], sec: ["Security", "Güvenlik"], evl: ["Evaluation", "Değerlendirme"],
  lcl: ["Local compute", "Yerel donanım"], cld: ["Cloud costs", "Bulut maliyeti"], dcl: ["Shared lab", "Ortak lab"],
  ilm: ["İlmek · Learning game", "İlmek · Öğrenme oyunu"],
};

const views = {
  map: '<circle cx="12" cy="5" r="3"/><circle cx="5" cy="18" r="3"/><circle cx="19" cy="18" r="3"/><path d="m6 15 6-7 6 7"/>',
  flow: '<rect x="9" y="2" width="6" height="5" rx="1"/><rect x="2" y="16" width="6" height="5" rx="1"/><rect x="16" y="16" width="6" height="5" rx="1"/><path d="M12 7v4M5 16v-5h14v5"/>',
  game: '<path d="M8 5h8c3 0 5 4 6 11 .4 3-1.7 4-3.6 2.3L16 16H8l-2.4 2.3C3.7 20 1.6 19 2 16 3 9 5 5 8 5ZM6 10.5h4M8 8.5v4M15 11.6h.1M18 9.4h.1"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
};

function icon(markup, size = 24) {
  return `<svg aria-hidden="true" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="${size === 48 ? 2.5 : 1.85}" stroke-linecap="round" stroke-linejoin="round">${markup}</svg>`;
}

function fan(apps) {
  const height = apps.length * 100;
  return `<svg class="mind-fan" aria-hidden="true" viewBox="0 0 100 ${height}" preserveAspectRatio="none">${apps.map((code, index) => {
    const y = 50 + index * 100;
    return `<path data-tip="${code}" d="M0 ${height / 2} C48 ${height / 2} 50 ${y} 100 ${y}"/>`;
  }).join("")}</svg>`;
}

// Desktop rows share a height on both sides, with one empty unit between
// rows. The same ratios place the tapered stems and the centers of the fans.
function stem(index, y) {
  // The last curve hugs the outside of the atlas caption on tall displays.
  const [x, end, a, b] = [
    [450, 168, 400, 373], [403, 244, 375, 360],
    [421, 282, 385, 365], [451, 295, 389, 354],
  ][index];
  const offset = Math.sign(end - y) * 3;
  const shape = `M342 ${y} C${a + offset} ${y - 1} ${b + offset} ${end - 3} ${x} ${end - 3}
    V${end + 3} C${b - offset} ${end + 3} ${a - offset} ${y + 1} 342 ${y}Z`;
  return `<svg class="mind-stem" aria-hidden="true" viewBox="0 0 1000 500" preserveAspectRatio="none"><path d="${shape}"/></svg>`;
}

export function renderMindMap({ locale, nodes, attributes }) {
  const say = (en, tr) => label(locale, en, tr);
  const byCode = new Map(nodes.map(node => [node.app.code, node]));
  const assigned = new Set();
  function link(code, type = "leaf") {
    const node = byCode.get(code);
    if (!node || !names[code] || assigned.has(code)) throw new Error(`Missing or duplicate mind map entry: ${code}`);
    assigned.add(code);
    const { app } = node;
    const title = [app.title[locale], applicationOwnership(app, locale)].filter(Boolean).join(" · ");
    // The visible caption already supplies the code, including in cloned reading paths.
    const prefix = code.toUpperCase() + " — ";
    const detail = title.startsWith(prefix) ? title.slice(prefix.length) : title;
    const related = [...new Set([...(app.upstreamApps ?? []), ...(app.downstreamApps ?? [])])].join(" ");
    const image = type === "origin" ? '<img src="/images/profile/learning-mind.webp" width="672" height="896" loading="lazy" decoding="async" alt="">' : "";
    const start = app.address ? `a href="${escapeHtml(applicationUrl(app, locale))}" target="_blank" rel="noreferrer"` : "span";
    return `<${start} class="mind-link mind-${type}" ${attributes(node)} data-related="${related}" title="${escapeHtml(title)}">${image}<span class="mind-caption"><img class="mind-symbol" src="/icons/apps/${code}.svg" width="18" height="18" loading="lazy" alt=""><b>${code.toUpperCase()}</b> <span>${escapeHtml(say(...names[code]))}</span>${type === "leaf" ? "" : arrow("upRight")}</span><span class="sr-only mind-name"> · ${escapeHtml(detail)}</span></${app.address ? "a" : "span"}>`;
  }

  const half = branches.length / 2;
  const rows = branches.slice(0, half).map(({ apps }, i) => Math.max(apps.length, branches[i + half].apps.length));
  const units = rows.reduce((sum, count) => sum + count + 1, -1);
  const centers = rows.map((count, index) => {
    const top = rows.slice(0, index).reduce((sum, n) => sum + n + 1, 0);
    return Math.round(500 * (top + count / 2) / units);
  });
  const content = branches.map(({ id, name, apps, question, trail, icon: glyph }, i) => {
    if (!trail.every(code => byCode.get(code)?.app.address)) throw new Error(`Missing application in the ${id} reading path`);
    const row = i % half;
    return `          <div class="mind-branch mind-${i < half ? "left" : "right"}" data-topic="${id}" style="--lane: ${row + 1}; --slots: ${rows[row]}">
            ${stem(row, centers[row])}
            <h3><button type="button" class="mind-topic" disabled aria-expanded="false" aria-controls="trail-${id}">${icon(glyph, 48)}<span>${escapeHtml(say(...name))}</span></button></h3>
            <div class="mind-trail" id="trail-${id}" data-trail="${trail.join(" ")}" hidden>
              <p>${escapeHtml(say(...question))}</p>
              <ol></ol>
              <button type="button" aria-label="${say("Close path", "Rotayı kapat")}">${icon(views.close)}</button>
            </div>
            ${fan(apps)}
            <div class="mind-leaves">
              ${apps.map(code => link(code)).join("\n              ")}
            </div>
          </div>`;
  });
  const origin = link("aia", "origin");
  const game = link("ilm", "game");
  for (const code of byCode.keys()) {
    if (!assigned.has(code)) throw new Error(`Choose a mind map branch for ${code}`);
  }
  return `        <div class="map-heading">
          <h2 id="system-focus-title-${locale}">AI Learning System</h2>
          <p id="learning-description"><span class="map-intro"><span class="map-guidance">${say("Pick a branch for a guided path, or open an app directly.", "Bir dal seçip rotayı izle ya da doğrudan bir uygulama aç.")}</span><span class="map-static">${say("Open an app by choosing its name.", "Uygulamayı açmak için adına dokun.")}</span></span><span class="flow-intro">${say("Follow the arrows through nine stages, from AI models to robotics.", "Modellerden robotiğe uzanan dokuz aşamayı oklar boyunca izle.")}</span></p>
          <div class="map-switch" role="radiogroup" aria-label="${say("Learning view", "Öğrenme görünümü")}">
            <label><input type="radio" name="learning-view" value="map" aria-controls="mind-map" checked>${icon(views.map)}${say("Mind map", "Zihin haritası")}</label>
            <label><input type="radio" name="learning-view" value="flow" aria-controls="learning-flow">${icon(views.flow)}${say("Learning flow", "Öğrenme akışı")}</label>
          </div>
        </div>
        <div class="mind-map" id="mind-map">
          <div class="mind-tree" style="--lanes: ${rows.map(n => `${n}fr`).join(" ")}; --units: ${units}">
            ${origin}
            <svg class="mind-root-line" viewBox="0 0 100 100" aria-hidden="true" preserveAspectRatio="none"><path d="M100 0C100 68 0 8 0 86V100"/></svg>
${content.join("\n")}
          </div>
          ${game}
        </div>`;
}
