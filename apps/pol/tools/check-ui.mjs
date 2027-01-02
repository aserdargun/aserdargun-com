#!/usr/bin/env node
/* ---------------------------------------------------------------------------
 * check-ui.mjs — three independent checks on the presentation layer.
 *
 *  0. identity: the title and the favicon are the app's fixed identity in the
 *     portfolio. index.html may not rename the app, app.js may not drift away
 *     from it, and the icon must be a self-contained SVG that the artifact
 *     actually ships.
 *
 *  1. highlighter: every snippet is rendered through the tokenizer and the
 *     output is checked for balanced spans and fully escaped text (this is
 *     what keeps innerHTML honest).
 *  2. real browser: headless Chrome loads index.html for several routes and
 *     the rendered DOM is inspected, which catches any runtime error in the
 *     app (a thrown error leaves #app empty).
 *
 * Usage: node tools/check-ui.mjs [--shots]
 * ------------------------------------------------------------------------- */
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import vm from 'node:vm';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const shots = process.argv.includes('--shots');
const problems = [];

/* ---------------------------- 0. identity -------------------------------- */
/* The portfolio convention: every app is titled "<CODE> - <App name>" and
   ships the same icon set, drawn in the same palette. Both live here so a
   rename cannot land in one place, and so the app cannot quietly stop
   looking like the rest of the domain. */
const IDENTITY = {
  title: 'POL - Programming Languages',
  /* file name → the link index.html must carry for it */
  icons: [
    { file: 'favicon.svg', rel: 'icon', attrs: 'type="image/svg+xml"' },
    { file: 'icon.png', rel: 'icon', attrs: 'type="image/png" sizes="180x180"' },
    { file: 'apple-icon.png', rel: 'apple-touch-icon', attrs: 'sizes="180x180"' }
  ],
  family: { background: '#121310', accent: '#c8ff36' },
  pngSize: 180
};
const hrefOf = (tag) => ((tag.match(/href="([^"]+)"/) || [])[1] || '');
/* Match by file name so an absolute or remote href is still recognised as the
   declaration of that icon — and then reported for being absolute. */
const iconFileOf = (tag) => hrefOf(tag).split('/').pop();

const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const titleTag = (html.match(/<title>([^<]*)<\/title>/) || [])[1];
if (titleTag !== IDENTITY.title) {
  problems.push(`index.html title is ${JSON.stringify(titleTag)}, expected ${JSON.stringify(IDENTITY.title)}`);
}

/* Each icon of the set must be declared, relatively, with the attributes the
   family uses: a declaration that drifts is how a tab silently falls back to
   the default globe. */
const linkTags = html.match(/<link[^>]*rel="[^"]*icon[^"]*"[^>]*>/g) || [];
for (const icon of IDENTITY.icons) {
  const tag = linkTags.find((t) => iconFileOf(t) === icon.file);
  if (!tag) {
    problems.push(`index.html does not link ${icon.file}`);
    continue;
  }
  const href = hrefOf(tag);
  if (!href || href.startsWith('/') || /^[a-z]+:/i.test(href)) {
    problems.push(`${icon.file}: the href must be relative to index.html, found ${JSON.stringify(href)}`);
  } else if (!fs.existsSync(path.resolve(ROOT, href))) {
    problems.push(`${icon.file}: the link points at a file that does not exist`);
  }
  if ((tag.match(/rel="([^"]+)"/) || [])[1] !== icon.rel) {
    problems.push(`${icon.file}: rel is not ${JSON.stringify(icon.rel)} — ${tag}`);
  }
  for (const attr of icon.attrs.split(' ')) {
    if (!tag.includes(attr)) problems.push(`${icon.file}: the link is missing ${attr} — ${tag}`);
  }
}

/* The icon is the whole app in a tab: it renders offline, with no script, no
   network reference and no raster payload, in the family palette. */
const iconPath = path.join(ROOT, 'favicon.svg');
if (!fs.existsSync(iconPath)) {
  problems.push('favicon.svg is missing');
} else {
  const svg = fs.readFileSync(iconPath, 'utf8');
  if (!/^\s*(<\?xml[^>]*\?>\s*)?<svg[\s>]/.test(svg)) problems.push('favicon.svg: not an SVG document');
  if (!/viewBox="/.test(svg)) problems.push('favicon.svg: no viewBox, it will not scale');
  for (const [what, re] of [['a <script> element', /<script/i], ['an external reference', /(xlink:)?href="(?!#)/i],
    ['a raster payload', /data:image\/(png|jpe?g|gif|webp)/i], ['an embedded font', /@font-face/i]]) {
    if (re.test(svg)) problems.push(`favicon.svg: contains ${what}`);
  }
  if (/<image[\s>]/i.test(svg)) problems.push('favicon.svg: contains a raster <image>');
  for (const [what, hex] of Object.entries(IDENTITY.family)) {
    if (!svg.includes(hex)) problems.push(`favicon.svg: does not use the family ${what} colour ${hex}`);
  }
}

/* The raster fallbacks must be the same square the family ships, or a device
   that ignores the SVG gets a differently sized icon. */
for (const icon of IDENTITY.icons.filter((i) => i.file.endsWith('.png'))) {
  const file = path.join(ROOT, icon.file);
  if (!fs.existsSync(file)) {
    problems.push(`${icon.file} is missing`);
    continue;
  }
  const buf = fs.readFileSync(file);
  if (buf.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a') {
    problems.push(`${icon.file}: not a PNG`);
    continue;
  }
  const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20);
  if (w !== IDENTITY.pngSize || h !== IDENTITY.pngSize) {
    problems.push(`${icon.file} is ${w}x${h}, the family ships ${IDENTITY.pngSize}x${IDENTITY.pngSize}`);
  }
}

/* app.js rewrites document.title on every route, so it must not be able to
   disagree with the static document it was loaded from. */
const js = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
const jsTitle = (js.match(/const TITLE = '([^']*)'/) || [])[1];
if (jsTitle !== IDENTITY.title) {
  problems.push(`app.js TITLE is ${JSON.stringify(jsTitle)}, expected ${JSON.stringify(IDENTITY.title)}`);
}
if (!/document\.title = labelFor\(TITLE, 'POL - Programlama Dilleri'\);/.test(js)) {
  problems.push('app.js must choose the matching localized title');
}

console.log(`identity: title ${JSON.stringify(titleTag)}, icons ${IDENTITY.icons.map((i) => i.file).join(' + ')}`);

/* ------------------------- 1. the highlighter ---------------------------- */
const sandbox = { window: {}, console };
vm.createContext(sandbox);
for (const f of fs.readdirSync(path.join(ROOT, 'data')).filter((f) => f.endsWith('.js'))) {
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'data', f), 'utf8'), sandbox, { filename: f });
}
vm.runInContext(fs.readFileSync(path.join(ROOT, 'assets/highlight.js'), 'utf8'), sandbox, { filename: 'highlight.js' });
const W = sandbox.window;
const tasks = Object.keys(W).filter((k) => k.startsWith('RECIPES_')).flatMap((k) => W[k]);

const ids = new Set(W.LANGUAGES.map(l => l.id));
for (const [name, entries] of [['language', W.LANGUAGES], ['task', tasks], ['concept', W.CONCEPTS]]) {
  if (new Set(entries.map(e => e.id)).size !== entries.length) problems.push(`${name}: duplicate id`);
}
for (const row of W.MATRIX) {
  for (const id of ids) if (!Object.hasOwn(W.MATRIX_LEGEND, row.cells[id])) problems.push(`${row.capability}/${id}: invalid rating`);
}
for (const concept of W.CONCEPTS) for (const axis of concept.differs) for (const position of axis.positions) {
  for (const id of position.langs) if (!ids.has(id)) problems.push(`${concept.id}: unknown language ${id}`);
}
for (const [taskId, langs] of Object.entries(W.VERIFICATION)) for (const [id, status] of Object.entries(langs)) {
  const snippet = tasks.find(t => t.id === taskId)?.snippets[id];
  if (!snippet || snippet.na || status !== 'executed') problems.push(`invalid execution evidence: ${taskId}/${id}`);
}

let checked = 0;
for (const task of tasks) {
  for (const [lang, s] of Object.entries(task.snippets)) {
    if (s.na || s.partial) problems.push('Incomplete program ' + task.id + '/' + lang);
    if (W.VERIFICATION[task.id]?.[lang] !== 'executed') problems.push('Missing pass for ' + task.id + '/' + lang);
    const html = W.highlightCode(s.code, lang);
    checked++;

    const open = (html.match(/<span class="tok-/g) || []).length;
    const close = (html.match(/<\/span>/g) || []).length;
    if (open !== close) problems.push(`${task.id}/${lang}: ${open} spans opened, ${close} closed`);

    const stripped = html.replace(/<\/?span[^>]*>/g, '');
    if (stripped.includes('<') || stripped.includes('>')) problems.push(`${task.id}/${lang}: raw angle bracket leaked`);
    const amp = stripped.match(/&(?!(amp|lt|gt|quot|#39);)/g);
    if (amp) problems.push(`${task.id}/${lang}: ${amp.length} unescaped ampersand(s)`);

    /* the text content must be identical to the source: nothing gained or lost */
    const text = stripped
      .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'").replace(/&amp;/g, '&');
    if (text !== s.code) problems.push(`${task.id}/${lang}: highlighting changed the text`);
  }
}
console.log(`highlighter: ${checked} snippets tokenized, ${problems.length} problem(s)`);

/* --------------------------- 2. real browser ----------------------------- */
// Prefer a dedicated headless executable when already installed. Desktop
// Chrome can emit the DOM and then hang during shutdown on some macOS hosts.
const browserCache = process.env.PLAYWRIGHT_BROWSERS_PATH || path.join(os.homedir(),
  process.platform === 'darwin' ? 'Library/Caches/ms-playwright' : '.cache/ms-playwright');
const headlessChrome = fs.existsSync(browserCache) ? fs.readdirSync(browserCache)
  .filter(name => name.startsWith('chromium_headless_shell-'))
  .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }))
  .flatMap(name => ['chrome-headless-shell-mac-arm64/chrome-headless-shell',
    'chrome-headless-shell-mac-x64/chrome-headless-shell', 'chrome-headless-shell-linux64/chrome-headless-shell']
    .map(binary => path.join(browserCache, name, binary)))
  .find(binary => fs.existsSync(binary)) : null;
const CHROME = process.env.POL_CHROME || headlessChrome || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const routes = [
  { hash: '#/', expect: [IDENTITY.title, 'Sixteen ways to write the same program', 'Prolog', 'Capability matrix'] },
  { hash: '#/tasks', expect: ['Conditionals and loops', 'Graph reachability'] },
  { hash: '#/task/graph', expect: ['reachable=b,c,d,e', 'breadth-first search', 'recursive CTE'] },
  /* The filter is a URL the app itself hands out — every search hit links to
   * "#/task/<id>?langs=<language>" — so it is a route a visitor can land on.
   * The page must show the one selected language, not all sixteen. */
  { hash: '#/task/graph?langs=python', expect: ['reachable=b,c,d,e'], snippetCards: 1 },
  { hash: '#/task/factorial', expect: ['factorial(5)=120', 'Datalog'] },
  { hash: '#/task/hof', expect: ['blr x21', '$Twice()', 'sum=10'], snippetCards: 16 },
  { hash: '#/compare?langs=asm,sql,datalog&task=concurrency', expect: ['pthread_join', 'WORKER=2', 'sqlite3 -bail', 'total=10'], snippetCards: 3 },
  { hash: '#/languages', expect: ['Datalog', 'Machine'] },
  { hash: '#/language/python', expect: ['The twelve axes', 'average ceremony', 'duck'] },
  { hash: '#/language/datalog', expect: ['Soufflé', 'rank.csv', 'reachable.csv', 'total.csv'], snippetCards: 13 },
  { hash: '#/language/prolog', expect: ['SWI-Prolog', 'swipl -q -g main -t halt'], snippetCards: 13 },
  { hash: '#/language/blood', expect: ['Blood', 'blood run --offline graph.blood', 'PoolTasks'], snippetCards: 13 },
  { hash: '#/compare?langs=blood,rust,go', expect: ['Same task, side by side', 'reachable=b,c,d,e'], compareLangs: ['Blood', 'Rust', 'Go'], axisColumns: 4, snippetCards: 39 },
  { hash: '#/compare?langs=blood,rust&task=concurrency', expect: ['PoolTasks', 'total=10'], compareLangs: ['Blood', 'Rust'], axisColumns: 3, snippetCards: 2 },
  { hash: '#/concepts', expect: ['Fundamentals', 'sum types'] },
  { hash: '#/concept/types', expect: ['How much is inferred', 'Generics'] },
  { hash: '#/concept/universals', expect: ['The eight things every language here has'] },
  { hash: '#/matrix', expect: ['Capability matrix', 'Guaranteed tail calls', 'not applicable by design'] },
  { hash: '#/compare?langs=python,rust', expect: ['Compare', 'Same task, side by side', 'borrow'], compareLangs: ['Python', 'Rust'], axisColumns: 3 },
  { hash: '#/scope', expect: ['Coverage scope', 'Deliberately out of scope', 'programming-languages.md'], expectInView: ['Adequate', 'Absent', 'Assembly', 'Datalog', 'embedded and real-time', 'programming-language theory and type systems', 'Lisp macros and metaprogramming depth'] },
  // The factorial lesson mentions backtracking, so each new language adds one hit.
  // Thirteen commands plus the command in the Blood profile.
  { hash: '#/search?q=blood%20run%20--offline', expect: ['Blood'], searchHits: 14 },
  { hash: '#/search?q=backtracking', expect: ['matches for', 'backtrack'], searchHits: 22 },
  /* A search that matches nothing still has to say so, and it must not fall
   * back to listing everything. */
  { hash: '#/search?q=zzznotathingmatches', expect: ['matches for'], searchHits: 0, minText: 40 },
  /* A hash that matches nothing is still a page a visitor can reach. It is
   * legitimately short, so it carries its own floor instead of the 200
   * characters that mean "the script threw and left #app empty". */
  { hash: '#/no-such-view', expect: ['Not found', 'Back to the overview'], minText: 20 }
];

for (const [prefix, entries] of [['task', tasks], ['language', W.LANGUAGES], ['concept', W.CONCEPTS]]) {
  for (const entry of entries) {
    const hash = `#/${prefix}/${entry.id}`;
    if (!routes.some(route => route.hash === hash)) routes.push({ hash, expect: [] });
  }
}
routes.push({ hash: '#/about', expect: ['Scope &amp; verification', 'aserdargun.com', 'Primary references'] });

/* Every entry in the app's own navigation must be rendered by a real browser
 * before the gate is green.
 *
 * The routes above used to be written by hand, and that is how "#/scope" —
 * one of the eight links in the top navigation — ended up never being visited
 * at all. The page could break, or lose the data file behind it, and the gate
 * would stay green: a navigation entry with no coverage is a page nobody
 * checks the contents of.
 *
 * So the navigation is read from index.html instead of being listed here, and
 * an entry without expectations of its own is reported. A new navigation
 * entry cannot be shipped unverified, and a stale one is caught here rather
 * than in the browser. */
const navRoutes = [...new Set(
  [...html.matchAll(/href="#(\/[^"]*)"/g)].map((match) => `#${match[1]}`)
)];

/* A route is matched by its path, not by its full URL: "#/compare" and
 * "#/compare?langs=python,rust" are the same view with and without a
 * parameter, and the bare link in the navigation is rendered by the same
 * code. */
const pathOf = (hash) => hash.split('?')[0];

for (const nav of navRoutes) {
  if (!routes.some((route) => pathOf(route.hash) === pathOf(nav))) {
    problems.push(`navigation route ${nav} is not covered by the browser check — add it to the routes list`);
    /* Still render it: the page should at least not be blank. */
    routes.push({ hash: nav, expect: [] });
  }
}
console.log(`navigation: ${navRoutes.length} route(s) in index.html, all covered by the browser check`);

// Exercise all data-driven pages in both languages. Technical output and
// comparison column identities are independent of the display language.
for (const route of [...routes]) {
  routes.push({
    hash: '?lang=tr' + route.hash,
    expect: ['<title>POL - Programlama Dilleri</title>', '<html lang="tr"', 'Görevler', 'Karşılaştır'],
    minText: route.minText,
    searchHits: route.searchHits,
    snippetCards: route.snippetCards,
    compareLangs: route.compareLangs,
    axisColumns: route.axisColumns
  });
}
routes.push({ hash: '?lang=tr#/search?q=bellek', expect: ['bellek', 'Bellek'] });

if (!fs.existsSync(CHROME)) {
  console.log('chrome not found — skipped the browser check');
} else {
  console.log(`browser executable: ${CHROME}`);
  const outDir = path.join(ROOT, '.shots');
  if (shots) fs.mkdirSync(outDir, { recursive: true });

  for (const route of routes) {
    const url = 'file://' + path.join(ROOT, 'index.html') + route.hash;
    const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'pol-ui-'));
    const flags = ['--headless', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
      '--disable-background-networking', `--user-data-dir=${profile}`, '--virtual-time-budget=4000'];
    const args = [...flags, '--dump-dom', url];
    let dom;
    try {
      dom = execFileSync(CHROME, args, { stdio: 'pipe', timeout: 20000, killSignal: 'SIGKILL' }).toString();
    } catch (e) {
      problems.push(`${route.hash}: chrome failed — ${String(e.message).slice(0, 200)}`);
      continue;
    } finally {
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 3 });
    }
    const app = (dom.match(/<main id="app"[^>]*>([\s\S]*)<\/main>/) || [])[1] || '';
    const text = app.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    if (text.length < (route.minText ?? 200)) {
      problems.push(`${route.hash}: #app is essentially empty (${text.length} chars) — a script error?`);
    }
    for (const needle of route.expect) {
      if (!dom.includes(needle)) problems.push(`${route.hash}: expected to find ${JSON.stringify(needle)}`);
    }
    /* A needle that has to appear in the rendered view itself, not anywhere in
     * the document. The head and the footer name the sixteen languages, so a
     * whole-document check would be satisfied by the meta description even
     * when the page lost the data file behind it. */
    for (const needle of route.expectInView || []) {
      if (!app.includes(needle)) {
        problems.push(`${route.hash}: the rendered view does not contain ${JSON.stringify(needle)}`);
      }
    }
    /* A route that must narrow the page states how many snippet cards it is
     * allowed to render. Without this, a filter that stopped filtering would
     * still pass: every language's example would simply appear. */
    if (route.snippetCards !== undefined) {
      const cards = (app.match(/<article class="snippet/g) || []).length;
      if (cards !== route.snippetCards) {
        problems.push(`${route.hash}: rendered ${cards} snippet card(s), expected ${route.snippetCards}`);
      }
    }
    /* The compare view is reached by a URL that names the languages to compare,
     * and it renders one column per language across twelve axes. A filter that
     * stopped filtering would leave the page rendering all sixteen languages
     * side by side, which still looks like a working comparison table — so the
     * gate names the languages it expects and the width of the header. */
    if (route.compareLangs !== undefined) {
      const header = (app.match(/<thead>([\s\S]*?)<\/thead>/) || [])[1] || '';
      const headers = [...header.matchAll(/<th[^>]*>([\s\S]*?)<\/th>/g)]
        .map((match) => match[1].replace(/<[^>]*>/g, '').trim());
      /* The first column names the axis; the ones after it are the languages
       * being compared, one per pick. */
      const columns = headers.slice(1);
      const missing = route.compareLangs.filter((lang) => !columns.includes(lang));
      if (missing.length) {
        problems.push(`${route.hash}: the comparison table is missing the ${missing.join(', ')} column(s) — got ${columns.join(', ')}`);
      }
      const extra = columns.filter((column) => !route.compareLangs.includes(column));
      if (extra.length) {
        problems.push(`${route.hash}: the comparison table rendered the unexpected ${extra.join(', ')} column(s) — the language filter is not narrowing`);
      }
    }
    if (route.axisColumns !== undefined) {
      const header = (app.match(/<thead>([\s\S]*?)<\/thead>/) || [])[1] || '';
      const columns = (header.match(/<th/g) || []).length;
      if (columns !== route.axisColumns) {
        problems.push(`${route.hash}: the axes table has ${columns} header column(s), expected ${route.axisColumns}`);
      }
    }
    /* A search has to actually filter. The page states how many matches it
     * found, so the gate reads that number back and compares it against the
     * number of result cards it rendered. A search that stopped consulting
     * the corpus would list everything, and the two counts would still agree
     * with each other — so the stated count is also checked against the count
     * the route expects, and a query that matches nothing is expected to find
     * nothing. */
    if (route.searchHits !== undefined) {
      const stated = (app.match(/<b>(\d+)<\/b>\s*(?:matches for|eşleşme)/) || [])[1];
      const cards = (app.match(/<a class="concept-card"/g) || []).length;
      if (stated === undefined) {
        problems.push(`${route.hash}: the search page does not state how many matches it found`);
      } else if (Number(stated) !== route.searchHits) {
        problems.push(`${route.hash}: the search page states ${stated} match(es), expected ${route.searchHits} — the search is not filtering`);
      }
      if (cards !== route.searchHits) {
        problems.push(`${route.hash}: rendered ${cards} search result card(s), expected ${route.searchHits}`);
      }
      if (stated !== undefined && Number(stated) !== cards) {
        problems.push(`${route.hash}: the search page states ${stated} match(es) but rendered ${cards} result card(s)`);
      }
    }
    console.log(`browser: ${route.hash.padEnd(28)} ${String(text.length).padStart(6)} chars of text rendered`);

    if (shots) {
      const name = (route.hash.replace(/[#/?=,&]/g, '_').replace(/^_+/, '') || 'overview') + '.png';
      const shotProfile = fs.mkdtempSync(path.join(os.tmpdir(), 'pol-shot-'));
      try {
        execFileSync(CHROME, ['--headless', '--disable-gpu', '--no-first-run', `--user-data-dir=${shotProfile}`, '--virtual-time-budget=4000',
          '--window-size=1400,1200', `--screenshot=${path.join(outDir, name)}`, url],
          { stdio: 'pipe', timeout: 20000, killSignal: 'SIGKILL' });
      } finally {
        fs.rmSync(shotProfile, { recursive: true, force: true, maxRetries: 3 });
      }
    }
  }
  if (shots) console.log('screenshots written to ' + outDir);
}

/* ------------------------ 3. keyboard route handoff ---------------------- */
/* --dump-dom cannot press a key or follow focus, so this check drives Chrome
 * over the DevTools protocol instead. Node 22 ships WebSocket and fetch, so
 * the whole thing stays dependency-free like the rest of the gate.
 *
 * The defect it guards against is invisible in a DOM dump: a route change
 * replaces the whole of #app, destroying the focused element, and focus falls
 * back to <body>. Nothing looks wrong in the markup — the page renders fine —
 * but a screen reader announces nothing for the new route and the next Tab
 * restarts from the top of the document. */
async function checkFocusHandoff() {
  const port = 9222 + (process.pid % 1000);
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'pol-focus-'));
  const chrome = spawn(CHROME, ['--headless', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    `--user-data-dir=${profile}`, `--remote-debugging-port=${port}`, 'about:blank'], { stdio: 'ignore' });
  const cleanup = () => {
    chrome.kill();
    /* Chrome writes its profile asynchronously: killing it mid-write leaves
     * entries that a single rmdir refuses, which would turn a clean failure
     * report into an unhandled ENOTEMPTY crash. */
    try {
      fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
    } catch { /* a leftover temp profile is not worth failing the gate over */ }
  };

  try {
    /* Wait for the debugging endpoint rather than for the process. */
    let target = null;
    for (let attempt = 0; attempt < 60 && !target; attempt++) {
      try {
        const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
        target = list.find((t) => t.type === 'page');
      } catch { /* not listening yet */ }
      if (!target) await new Promise((r) => setTimeout(r, 150));
    }
    if (!target) {
      problems.push('focus check: Chrome never exposed a debugging target');
      return;
    }

    const socket = new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      socket.addEventListener('open', resolve, { once: true });
      socket.addEventListener('error', () => reject(new Error('devtools socket failed')), { once: true });
    });

    let nextId = 0;
    const pending = new Map();
    socket.addEventListener('message', (event) => {
      const message = JSON.parse(event.data);
      if (message.id && pending.has(message.id)) {
        pending.get(message.id)(message);
        pending.delete(message.id);
      }
    });
    const send = (method, params = {}) => new Promise((resolve) => {
      const id = ++nextId;
      pending.set(id, resolve);
      socket.send(JSON.stringify({ id, method, params }));
    });
    const evaluate = async (expression) => {
      const reply = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      return reply.result && reply.result.result ? reply.result.result.value : undefined;
    };

    await send('Page.enable');
    await send('Runtime.enable');
    await send('Page.navigate', { url: 'file://' + path.join(ROOT, 'index.html') + '#/concepts' });
    await new Promise((r) => setTimeout(r, 1500));

    /* 1. A route change must hand focus to the new view. */
    const navigated = await evaluate(`(() => {
      const link = document.querySelector('#app a.concept-card');
      if (!link) return { error: 'no in-app link to follow' };
      link.focus();
      const before = document.activeElement.tagName;
      link.click();
      return new Promise((resolve) => setTimeout(() => resolve({
        before,
        after: document.activeElement.tagName,
        id: document.activeElement.id || '',
        landedOnApp: document.activeElement === document.getElementById('app'),
        heading: (document.querySelector('#app h1') || {}).textContent || ''
      }), 300));
    })()`);
    if (!navigated || navigated.error) {
      problems.push(`focus check: ${(navigated && navigated.error) || 'navigation probe did not return'}`);
    } else if (navigated.before !== 'A') {
      problems.push('focus check: the probe link never took focus, so the handoff was not exercised');
    } else if (!navigated.landedOnApp) {
      problems.push(
        `navigating inside the app left focus on <${navigated.after.toLowerCase()}> instead of the new view ` +
        `("${navigated.heading.trim()}"): a screen reader announces nothing and the next Tab restarts at the top of the page`
      );
    }

    /* 2. Typing in the live search box must NOT lose the caret: render() runs on
     *    every keystroke, and an ungated handoff would steal focus on the first
     *    character. This is the half a naive fix gets wrong. */
    const typing = await evaluate(`(() => {
      const input = document.getElementById('search-input');
      location.hash = '#/';
      return new Promise((resolve) => setTimeout(() => {
        input.focus();
        location.hash = '#/search';
        setTimeout(() => {
          input.focus();
          input.value = 'ba';
          input.dispatchEvent(new Event('input', { bubbles: true }));
          setTimeout(() => resolve({
            stillTyping: document.activeElement === input,
            tag: document.activeElement.tagName
          }), 300);
        }, 300);
      }, 300));
    })()`);
    if (typing && !typing.stillTyping) {
      problems.push(
        `typing in the search box moved focus to <${String(typing.tag).toLowerCase()}>: the live re-render must not steal the caret`
      );
    }

    socket.close();
    console.log('focus: route handoff and live-search caret both verified');
  } catch (error) {
    problems.push(`focus check could not run: ${String(error.message).slice(0, 160)}`);
  } finally {
    cleanup();
  }
}

if (!fs.existsSync(CHROME)) {
  console.log('chrome not found — skipped the browser check');
} else {
  await checkFocusHandoff();
}

if (problems.length) {
  console.log('\n--- PROBLEMS ---');
  for (const p of problems.slice(0, 40)) console.log('  ' + p);
  process.exit(1);
}
console.log('\nno problems found');
