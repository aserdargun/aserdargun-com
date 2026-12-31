import { applicationUrl } from "./application-links.mjs";
import { escapeHtml, label } from "./site-markup.mjs";

const paths = {
  down: "M12 3v18m-8-8 8 8 8-8",
  upRight: "M5 19 19 5M5 5h14v14",
  left: "M21 12H3m8-8-8 8 8 8",
  right: "M3 12h18m-8-8 8 8-8 8",
  chevron: "m6 9 6 6 6-6",
};

export function arrow(direction) {
  return `<svg class="arrow" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[direction]}"/></svg>`;
}

const github = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .7a11.6 11.6 0 0 0-3.67 22.6c.58.1.79-.25.79-.56v-2.18c-3.24.7-3.92-1.37-3.92-1.37-.53-1.34-1.29-1.7-1.29-1.7-1.06-.72.08-.71.08-.71 1.17.08 1.79 1.2 1.79 1.2 1.04 1.79 2.74 1.27 3.41.97.11-.75.41-1.27.74-1.56-2.58-.29-5.3-1.29-5.3-5.74 0-1.27.46-2.3 1.2-3.12-.12-.29-.52-1.47.12-3.07 0 0 .98-.31 3.2 1.19a11.15 11.15 0 0 1 5.82 0c2.22-1.5 3.2-1.19 3.2-1.19.64 1.6.24 2.78.12 3.07.75.82 1.2 1.85 1.2 3.12 0 4.46-2.72 5.44-5.32 5.73.42.36.79 1.07.79 2.16v3.2c0 .31.21.67.8.56A11.6 11.6 0 0 0 12 .7Z"/></svg>';
const linkedin = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M3 1h18q2 0 2 2v18q0 2-2 2H3q-2 0-2-2V3q0-2 2-2Zm3.2 3.2a1.85 1.85 0 1 0 0 3.7 1.85 1.85 0 0 0 0-3.7ZM4.6 9.5v10h3.2v-10Zm5.25 0v10h3.12v-5c0-1.46.3-2.62 1.94-2.62 1.61 0 1.65 1.46 1.65 2.72v4.9h3.12v-5.55c0-2.7-.58-4.71-3.69-4.71a3.26 3.26 0 0 0-3 1.65h-.04V9.5Z"/></svg>';
const community = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="7" r="3.6"/><circle cx="4" cy="9" r="2.6"/><circle cx="20" cy="9" r="2.6"/><path d="M5.6 20v-1.6a6.4 6.4 0 0 1 12.8 0V20zM.4 18v-1.4a4 4 0 0 1 5.8-3.5A7.8 7.8 0 0 0 4 18zM23.6 18v-1.4a4 4 0 0 0-5.8-3.5A7.8 7.8 0 0 1 20 18z"/></svg>';
const pin = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path fill-rule="evenodd" d="M12 23C9 19 4 13.2 4 9a8 8 0 0 1 16 0c0 4.2-5 10-8 14Zm0-11a3.1 3.1 0 1 0 0-6.2 3.1 3.1 0 0 0 0 6.2Z"/></svg>';

export function renderSystemFocus({ locale }) {
  const say = (en, tr) => label(locale, en, tr);
  return `    <section class="system-focus" id="top" aria-labelledby="role-title">
      <div class="profile-width profile-hero">
        <div class="profile-intro">
          <h1 id="role-title" lang="en">Forward-deployed
AI Engineer.</h1>
          <p>${say("I’m Serdar Gündoğdu. As an FDE, I work alongside engineers in factories and power plants to build AI tools for the decisions they make on shift.", "Ben Serdar Gündoğdu. FDE olarak fabrika ve santral ekipleriyle birlikte vardiyada karar alırken kullanacakları yapay zekâ araçları geliştiriyorum.")}</p>
          <div class="profile-actions">
            <a class="profile-action" href="#work">${say("Explore my work", "Projelerimi keşfet")} ${arrow("down")}</a>
            <a href="${say("/", "/tr/")}about/">${say("My story", "Hikâyem")} ${arrow("upRight")}</a>
          </div>
          <div class="profile-social">
            <a href="https://github.com/aserdargun" target="_blank" rel="noreferrer">${github} GitHub</a>
            <a href="https://www.linkedin.com/in/serdargundogdu/" target="_blank" rel="noreferrer">${linkedin} LinkedIn</a>
            <a class="community-link" href="https://watt2work.com/${locale}/" target="_blank" rel="noreferrer">${community} ${say("Watt2Work community", "Watt2Work topluluğu")}</a>
            <span>${pin} ${say("Istanbul", "İstanbul")}, TR</span>
          </div>
        </div>
        <img class="profile-portrait" src="/images/profile/serdar.webp" alt="${say("Illustrated portrait of Serdar Gündoğdu", "Serdar Gündoğdu’nun çizim portresi")}" width="1402" height="1122" fetchpriority="high">
      </div>
    </section>`;
}

// Keep destinations, localized names and the total in sync with the map.
const features = [
  ["pdt", 526, "Look inside a centrifugal pump and locate its sensors in 3D.", "Santrifüj pompanın kesitini aç, sensörlerin yerini 3B modelde incele."],
  ["gex", 490, "Follow a kernel from a block of threads to a memory access.", "Bir kernel’in iş parçacığı bloklarından belleğe uzanan yolunu izle."],
  ["hex", 598, "Trace a robot’s movement from actuator to joint in 3D.", "Bir robotun hareketini 3B modelde motordan ekleme kadar takip et."],
];

export function renderSelectedWork({ locale, data }) {
  const say = (en, tr) => label(locale, en, tr);
  const count = data.applications.length;
  const links = features.map(([code, height, en, tr]) => {
    const app = data.applications.find(item => item.code === code);
    if (!app?.address) throw new Error(`Missing featured application: ${code}`);
    return `        <a class="project-link" href="${escapeHtml(applicationUrl(app, locale))}" target="_blank" rel="noreferrer">
          <div class="project-art">
            <img src="/images/profile/${code}.webp" width="971" height="${height}" alt="" loading="lazy">
            <span>${code.toUpperCase()}</span>${arrow("right")}
          </div>
          <h3>${escapeHtml(app.title[locale])}</h3>
          <p>${say(en, tr)}</p>
        </a>`;
  });
  return `    <section class="profile-width selected-work" id="work" aria-labelledby="work-title">
      <div class="profile-heading">
        <h2 id="work-title">${say("Selected work", "Seçili projeler")}</h2>
        <a href="${say("/", "/tr/")}applications/">${say(`All ${count} applications`, `${count} uygulamanın tümü`)} ${arrow("upRight")}</a>
      </div>
      <div class="project-strip">
${links.join("\n")}
      </div>
    </section>`;
}

const chapters = [
  {
    id: "steel",
    en: ["Steel", "Coils waiting in a steel mill", "“What changed since the last shift?” I asked that question on a steel pipe production line. Years later I was asking it again in a power plant."],
    tr: ["Çelik", "Çelik fabrikasında sıralanmış sac ruloları", "“Önceki vardiyadan bu yana ne değişti?” Çelik boru üretirken sık sık bu soruyu sorardım. Yıllar sonra bir santralde yine aynı sorunun peşindeydim."],
  },
  {
    id: "hydro",
    en: ["Power generation", "Generators in a hydroelectric plant", "A bearing is running hotter. Has the unit picked up load, or is something else going on? In power generation, I learned how much the answer depends on what the unit was doing."],
    tr: ["Elektrik üretimi", "Bir hidroelektrik santralinin jeneratör salonu", "Türbin yatağı ısınıyor. Ünitenin yükü mü arttı, yoksa başka bir şey mi oluyor? Santralde öğrendiğim ilk işlerden biri, sıcaklık eğrisinin yanına yük eğrisini koymaktı."],
  },
  {
    id: "local",
    en: ["Local AI", "On-site servers and network cables", "Today I’m working on SantralPilot AI. I want an engineer to trace a warning back to a measurement and a maintenance record, with the data staying on site."],
    tr: ["Yerel yapay zekâ", "Tesis içindeki sunucular ve ağ kabloları", "SantralPilot AI’da bir mühendisin, veriyi tesis dışına çıkarmadan, bir uyarının dayandığı ölçüme ve bakım kaydına ulaşabilmesi için çalışıyorum."],
  },
];

export function renderFieldStory({ locale }) {
  const say = (en, tr) => label(locale, en, tr);
  const paragraphs = chapters.map((chapter, i) =>
    `            <p data-scene-text${i ? " hidden" : ""}>${escapeHtml(chapter[locale][2])}</p>`);
  const scenes = chapters.map(({ id, [locale]: [title, alt] }, i) => `        <figure data-scene${i ? " hidden" : ""}>
          <div class="scene-art"><img src="/images/profile/${id}.webp" width="1060" height="488" alt="${escapeHtml(alt)}" ${i ? 'loading="lazy"' : 'fetchpriority="high"'}></div>
          <figcaption><span>0${i + 1} / 0${chapters.length}</span> ${escapeHtml(title)}</figcaption>
        </figure>`);
  return `    <section class="profile-width field-story" id="about" aria-labelledby="profile-name" data-field-story>
      <div class="field-copy">
        <h1 id="profile-name">Serdar<br> Gündoğdu<span>.</span></h1>
        <p class="field-title" lang="en">Forward-deployed AI Engineer (FDE)</p>
        <div class="field-text">
          <div aria-live="polite" aria-atomic="true">
${paragraphs.join("\n")}
          </div>
          <p>${say('At <a href="https://watt2work.com/">Watt2Work</a>, I build local AI tools with the engineers who make decisions on shift.', '<a href="https://watt2work.com/">Watt2Work</a>’te sahada karar veren mühendislerle birlikte yerel yapay zekâ araçları geliştiriyorum.')}</p>
        </div>
        <div class="profile-actions">
          <a class="profile-action" href="#approach">${say("How I work", "Nasıl çalışıyorum?")} ${arrow("down")}</a>
          <a href="#journey">${say("Career story", "Kariyerim")} ${arrow("down")}</a>
        </div>
      </div>
      <div class="field-gallery">
${scenes.join("\n")}
        <div class="scene-controls" hidden>
          <button type="button" data-scene-step="-1" aria-label="${say("Previous chapter", "Önceki bölüm")}">${arrow("left")}</button>
          <button type="button" data-scene-step="1" aria-label="${say("Next chapter", "Sonraki bölüm")}">${arrow("right")}</button>
        </div>
      </div>
    </section>
${renderFieldNote(locale)}`;
}

// Illustrative hourly samples only. The bearing signal is identical in all
// three cases. Unknown load means no comparable baseline for the last hours.
const signal = [62, 62.6, 62.3, 63, 63.2, 62.9, 63.6, 64, 64.7, 64.3, 65.4, 66, 65.8, 66.2, 67.1, 67, 66.9, 68.2, 69, 68.9, 69.6, 70.5, 70, 71.2, 72];
const examples = [
  {
    id: "steady",
    en: ["Steady load", "8 °C above expected.", "I’d show the shift engineer the gap and ask for an independent reading before assigning a cause."],
    tr: ["Yük sabit", "Beklenenin 8 °C üzerinde.", "Farkı vardiya mühendisine gösterir, nedenini yorumlamadan önce bağımsız bir ölçüm isterim."],
    expected: [62, 62.1, 62.3, 62.4, 62.6, 62.7, 62.6, 62.8, 63, 63.1, 63.1, 63.3, 63.4, 63.3, 63.5, 63.6, 63.6, 63.7, 63.6, 63.8, 64, 64, 63.9, 64, 64],
  },
  {
    id: "rising",
    en: ["Rising load", "1 °C above expected.", "The same rise looks different under higher load. I’d compare past runs at this load before flagging it."],
    tr: ["Yük artıyor", "Beklenenin 1 °C üzerinde.", "Yük arttığında bu sıcaklık beklediğime yakın. Uyarı vermeden önce ünitenin aynı yükteki geçmiş ölçümlerine bakarım."],
    expected: [62, 62.1, 62.4, 62.8, 63, 63.3, 63.6, 63.9, 64, 64.4, 64.8, 65.2, 65.6, 66.1, 66.4, 66.8, 67, 67.6, 68, 68.2, 69, 69.3, 69.9, 70.4, 71],
  },
  {
    id: "unknown",
    en: ["Missing load data", "No comparison yet.", "The load record ends at hour 12. I’d flag the missing data and hold off on a diagnosis."],
    tr: ["Yük verisi eksik", "Karşılaştırma için veri eksik.", "Yük kaydı 12. saatte kesiliyor. Eksik kaydı belirtir, veri tamamlanana kadar arıza yorumu yapmam."],
    expected: [62, 62.1, 62.3, 62.4, 62.6, 62.7, 62.6, 62.8, 63, 63.1, 63.1, 63.3, 63.4],
  },
];

function renderFieldNote(locale) {
  const say = (en, tr) => label(locale, en, tr);
  const x = hour => 45 + 20 * hour;
  const y = temperature => (156 - (temperature - 60) * 9).toFixed(1);
  const points = values => values.map((temp, hour) => `${x(hour)},${y(temp)}`).join(" ");
  const choices = examples.map(({ id, [locale]: [name] }, i) =>
    `            <label><input type="radio" name="load" value="${id}"${i ? "" : " checked"}> ${name}</label>`);
  const notes = examples.map(({ id, [locale]: [,title, note] }) =>
    `          <p data-case="${id}"><strong>${title}</strong> ${note}</p>`);
  const lines = examples.map(({ id, expected }) =>
    `          <polyline class="chart-expected" data-case="${id}" points="${points(expected)}"/>`);
  const grid = [
    ...[60, 65, 70, 75].map(temp =>
      `<path d="M45 ${y(temp)}h480"/><text x="34" y="${y(temp)}" dy="5" text-anchor="end">${temp}</text>`),
    ...[0, 4, 8, 12, 16, 20, 24].map(hour =>
      `<path d="M${x(hour)} 21v135"/><text x="${x(hour)}" y="178" text-anchor="middle">${hour}</text>`),
  ];
  return `    <section class="profile-width field-note" id="approach" aria-labelledby="case-title">
      <div class="case-copy">
        <h2 id="case-title">${say("Would you flag this bearing?", "Bu yatak için uyarı verir miydin?")}</h2>
        <p>${say("A turbine bearing warms from 62 to 72 °C in 24 hours. No plant alarm. Change the load to see how I’d read the same signal.", "Türbin yatağının sıcaklığı 24 saatte 62 °C’den 72 °C’ye çıktı. Santralde alarm yok. Ünite yükünü değiştir ve aynı ölçümü nasıl yorumladığıma bak.")}</p>
        <fieldset>
          <legend>${say("Unit load", "Ünite yükü")}</legend>
          <div class="case-options">
${choices.join("\n")}
          </div>
        </fieldset>
        <div class="case-result" aria-live="polite" aria-atomic="true">
${notes.join("\n")}
        </div>
      </div>
      <figure class="case-chart">
        <figcaption>
          <span>${say("Simulated example", "Sentetik örnek")}</span>
          <span class="legend-signal">${say("Measured", "Ölçülen")}</span>
          <span class="legend-expected">${say("Expected", "Beklenen")}</span>
        </figcaption>
        <svg viewBox="0 0 550 204" aria-hidden="true" fill="none">
          <g class="chart-grid">
            ${grid.join("\n            ")}
            <text x="5" y="12">°C</text>
            <text x="285" y="201" text-anchor="middle">${say("Time (h)", "Süre (saat)")}</text>
          </g>
${lines.join("\n")}
          <polyline class="chart-signal" points="${points(signal)}"/>
          <circle cx="${x(signal.length - 1)}" cy="${y(signal.at(-1))}" r="4" fill="var(--lime)"/>
        </svg>
      </figure>
    </section>`;
}
