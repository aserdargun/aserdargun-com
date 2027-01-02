/* ---------------------------------------------------------------------------
 * app.js — the whole application: router, views, rendering.
 * No framework, no build step, no network. Everything it needs is in ./data.
 * ------------------------------------------------------------------------- */
(function () {
  'use strict';

  /* The identity contract: index.html carries the same title, and
     tools/check-ui.mjs fails if the two ever drift apart. */
  const TITLE = 'POL - Programming Languages';

  /* ------------------------------- data ---------------------------------- */
  const tr = new URLSearchParams(location.search).get('lang') === 'tr';
  const labelFor = (en, turkish) => tr ? turkish : en;
  const protectedFields = new Set(['id', 'name', 'family', 'code', 'file', 'run', 'expect',
    'helloCmd', 'creator', 'key', 'langs', 'color', 'cells']);

  // Project only explanatory text. The source data, verification states and
  // copyable examples stay identical, even when a command resembles a label.
  const original = new WeakMap();
  function localize(value, field) {
    if (!tr || protectedFields.has(field)) return value;
    if (typeof value === 'string') {
      return Object.hasOwn(window.POL_TR, value) ? window.POL_TR[value] : value;
    }
    if (Array.isArray(value)) return value.map(item => localize(item, field));
    if (value && typeof value === 'object') {
      const translated = Object.fromEntries(Object.entries(value).map(([k, v]) => [k, localize(v, k)]));
      original.set(translated, value);
      return translated;
    }
    return value;
  }
  const LANGUAGES = localize(window.LANGUAGES) || [];
  const BY_ID = Object.fromEntries(LANGUAGES.map(l => [l.id, l]));
  const FAMILIES = localize(window.FAMILIES) || {};
  const AXES = localize(window.AXES) || [];
  const TASKS = [].concat(
    localize(window.RECIPES_BASICS) || [],
    localize(window.RECIPES_DATA) || [],
    localize(window.RECIPES_PARADIGMS) || [],
    localize(window.RECIPES_ERRORS) || [],
    localize(window.RECIPES_SYSTEMS) || []
  );
  const CONCEPTS = localize(window.CONCEPTS) || [];
  const SCOPE_RATINGS = localize(window.SCOPE_RATINGS) || [];
  const COVERED_LANGUAGES = window.COVERED_LANGUAGES || [];
  const EXCLUDED_FAMILIES = localize(window.EXCLUDED_FAMILIES) || [];
  const SCOPE_CAVEAT = localize(window.SCOPE_CAVEAT) || '';
  const MATRIX = localize(window.MATRIX) || [];
  const MATRIX_LEGEND = localize(window.MATRIX_LEGEND) || {};
  const VERIF = window.VERIFICATION || {};
  const tools = window.TOOLCHAINS;
  const toolNames = {
    asm: 'Clang', c: 'Clang', cpp: 'Clang++', rust: 'rustc', blood: 'Blood',
    go: 'Go', java: 'OpenJDK', csharp: '.NET SDK', python: 'Python', js: 'Node.js',
    bash: 'Bash', sql: 'SQLite', haskell: 'GHC (runghc)', ocaml: 'OCaml',
    prolog: 'SWI-Prolog', datalog: 'Soufflé'
  };
  const hl = window.highlightCode || ((code) => window.escapeHtml(code));
  const esc = window.escapeHtml || ((s) => s);

  if (tr) {
    document.documentElement.lang = 'tr';
    document.querySelector('.skip-link').textContent = 'İçeriğe geç';
    document.querySelector('.brand span').textContent = '· Programlama Dilleri';
    document.querySelector('.nav').setAttribute('aria-label', 'Ana menü');
    const navLabels = ['Genel bakış', 'Görevler', 'Diller', 'Temeller', 'Matris', 'Karşılaştır', 'Kapsam', 'Kaynaklar'];
    document.querySelectorAll('.nav a').forEach((link, i) => { link.textContent = navLabels[i]; });
    const search = document.getElementById('search-input');
    search.placeholder = 'Kod ve notlarda ara ( / )';
    search.setAttribute('aria-label', 'Ara');
    const theme = document.querySelector('[data-act="theme"]');
    theme.setAttribute('aria-label', 'Renk temasını değiştir');
    theme.title = 'Açık ve koyu tema arasında geçiş yap';
    document.querySelector('footer').innerHTML = `
      <p><b>POL · Programlama Dilleri.</b> Aynı görevleri on altı dilde inceleyin.
      Kod ve çıktılar yerel olarak gösterilir. Yeşil onay işareti, programın çalıştırıldığını ve beklenen sonucu verdiğini gösterir.</p>
      <p><a href="https://aserdargun.com/tr/">aserdargun.com</a> · <a href="https://gpu.aserdargun.com/?lang=tr">GPU temelleri</a> · <a href="https://gex.aserdargun.com/gex/anatomy?lang=tr">GEX deneyleri</a> · <a href="https://aserdargun.com/bld/?lang=tr">BLD · Blood laboratuvarı</a> · <a href="#/about">Kapsam ve kaynaklar</a></p>`;
    for (const tag of document.querySelectorAll('meta[name="description"],meta[property="og:description"],meta[name="twitter:description"]')) {
      tag.content = 'Aynı 13 görevi 16 programlama dilinde karşılaştırın. Her örneğin kodunu, çalıştırma komutunu ve doğrulanmış çıktısını inceleyin.';
    }
    for (const tag of document.querySelectorAll('meta[property="og:title"],meta[name="twitter:title"]')) tag.content = 'POL - Programlama Dilleri';
  }

  const TASK_BY_ID = {};
  TASKS.forEach((t) => { TASK_BY_ID[t.id] = t; });

  /* Every snippet is registered so the copy button can find its raw text. */
  const SNIPPETS = {};
  TASKS.forEach((task) => {
    Object.entries(task.snippets || {}).forEach(([lang, snip]) => {
      SNIPPETS[task.id + ':' + lang] = snip;
    });
  });

  const stats = {
    languages: LANGUAGES.length,
    tasks: TASKS.length,
    snippets: Object.keys(SNIPPETS).length,
    variants: Object.values(tools).reduce((sum, tool) => sum + tool.variants, 0),
    executed: TASKS.reduce((sum, t) => sum + LANGUAGES.filter(l => VERIF[t.id]?.[l.id] === 'executed').length, 0)
  };

  /* ------------------------------ helpers -------------------------------- */
  const familyOf = (id) => (BY_ID[id] && BY_ID[id].family) || 'systems';
  const familyLabel = (fam) => (FAMILIES[fam] && FAMILIES[fam].label) || fam;

  function chip(id, opts) {
    if (!BY_ID[id]) return '';
    const f = familyOf(id);
    const cls = 'chip' + (opts && opts.active ? ' active' : '') + (opts && opts.small ? ' small' : '');
    const action = opts && opts.action ? ` data-act="${opts.action}"` : '';
    return `<a class="${cls}" data-family="${esc(f)}" href="#/language/${id}"${action} title="${esc(
      BY_ID[id].tagline)}">${esc(BY_ID[id].name)}</a>`;
  }

  function effortMeter(level) {
    if (!level) return '';
    const marks = [1, 2, 3, 4, 5].map((n) => `<i class="${n <= level ? 'on' : ''}"></i>`).join('');
    const label = (tr ? ['', 'çok az', 'az', 'orta', 'fazla', 'çok fazla']
      : ['', 'trivial', 'easy', 'moderate', 'awkward', 'fights you'])[level];
    return `<span class="effort" title="${tr ? `Bu görevde gereken ek işlem miktarı · ${label}` : `How much ceremony this language needs for this task: ${label}`}">${marks}</span>`;
  }

  function toolLabel(id) {
    const { version, platform } = tools[id];
    const host = platform.replace('darwin-', 'macOS ').replace('linux-', 'Linux ');
    return esc(toolNames[id] + ' ' + version + ' · ' + host);
  }

  function verifiedBadge(taskId, lang) {
    if (VERIF[taskId]?.[lang] !== 'executed') {
      return `<span class="badge">${labelFor('unchecked', 'sınanmadı')}</span>`;
    }
    const detail = lang === 'datalog'
      ? labelFor('All output files and rows matched.', 'Çıktı dosyalarının adları ve tüm satırları eşleşti.')
      : labelFor('Output matched for these inputs.', 'Bu girdilerle beklenen çıktı elde edildi.');
    return `<span class="badge ok" title="${toolLabel(lang)} · ${detail}">${labelFor('✓ runs', '✓ çalıştı')}</span>`;
  }

  function snippetNote(text) {
    return esc(text).replace(/`([^`]+)`/g, '<code>$1</code>');
  }

  // A disclosure shows the comparison data from the verified build. No
  // example code or oracle is evaluated in the visitor's browser.
  function caseInput(task, input) {
    switch (task) {
      case 'functions': return `add(${input[0]}, ${input[1]}) · square(${input[0]}) · clamp(${input[2]})`;
      case 'errors': return `divide(${input.join(', ')}) · divide(${input[0]}, 0)`;
      case 'adt': return `circle(${input[0]}) · rect(${input[1]}, ${input[2]}) · unknown`;
      case 'concurrency': return `[${input.slice(0, 2)}] + [${input.slice(2)}]`;
      case 'graph': return input.map(edge => edge[0] + '→' + edge[1]).join(', ');
      default: return JSON.stringify(input);
    }
  }

  function caseOutput(output) {
    if (typeof output === 'string') {
      if (output === '') return labelFor('(no output)', '(çıktı yok)');
      if (output === '\n') return labelFor('(blank line)', '(boş satır)');
      return output.replace(/\n$/, '');
    }
    return Object.entries(output).map(([file, rows]) => {
      const text = rows.length
        ? rows.map(row => row === '' ? '""' : row).join('\n')
        : labelFor('(no rows)', '(satır yok)');
      return file + '\n' + text;
    }).join('\n\n');
  }

  function caseDetails(task, lang) {
    const rows = window.VARIANT_CHECKS[task.id];
    if (VERIF[task.id]?.[lang] !== 'executed' || !rows?.length) return '';
    return `<details class="variants">
      <summary>${labelFor('Additional checks', 'Ek sınamalar')} (${rows.length})</summary>
      ${rows.map(({ input, outputs }) => `<div class="variant">
        <span class="k">${labelFor('input', 'girdi')}</span>
        <code>${esc(caseInput(task.id, input))}</code>
        <span class="k">${labelFor('matched output', 'doğrulanan çıktı')}</span>
        <pre>${esc(caseOutput(outputs[lang] ?? outputs.default))}</pre>
      </div>`).join('')}
    </details>`;
  }

  function snippetCard(task, lang, _opts) {
    const snip = task.snippets[lang];
    const key = task.id + ':' + lang;
    const l = BY_ID[lang];
    const head = `<div class="card-head">
      ${chip(lang)}
      ${l ? `<span class="meta">${esc(lang === 'blood' ? 'v' + tools.blood.version : String(l.year))}</span>` : ''}
      ${effortMeter(snip.effort)}
      ${verifiedBadge(task.id, lang)}
      <span class="spacer"></span>
      <button class="btn ghost" data-act="copy" data-snip="${key}">${labelFor('copy', 'kopyala')}</button>
    </div>`;

    const bashLauncher = snip.run.startsWith("bash -c '");
    const runLabel = bashLauncher ? labelFor('Bash command', 'Bash komutu') : labelFor('run', 'komut');
    const run = `<div class="runrow${bashLauncher ? ' multiline' : ''}"><span class="k">${runLabel}</span>
        <code>${esc(snip.run)}</code>
        <button class="btn ghost tiny" data-act="copyrun" data-snip="${key}">${labelFor('copy', 'kopyala')}</button></div>`;
    const outputLabel = lang === 'datalog'
      ? labelFor('output files · tab-separated', 'çıktı dosyaları · sekmeyle ayrılmış')
      : labelFor('output', 'çıktı');
    const expect = `<div class="expect"><span class="k">${outputLabel}</span><pre>${esc(snip.expect)}</pre></div>`;
    const tested = bashLauncher ? toolLabel(lang) + ' + ' + toolLabel('bash') : toolLabel(lang);

    return `<article class="snippet" id="s-${task.id}-${lang}">
      ${head}
      <div class="code-wrap"><pre class="code"><code>${hl(snip.code, lang)}</code></pre></div>
      <p class="note">${snippetNote(snip.note)}</p>
      ${run}
      ${expect}
      ${caseDetails(task, lang)}
      <p class="tested-with">${labelFor('Tested with', 'Sınama ortamı')} · ${tested}</p>
    </article>`;
  }

  /* --------------------------- snippet layout ---------------------------- */
  function visibleLangs(task, filter) {
    const ids = Object.keys(task.snippets);
    const order = LANGUAGES.map((l) => l.id).filter((id) => ids.includes(id));
    return filter && filter.size ? order.filter((id) => filter.has(id)) : order;
  }

  function taskSnippetSection(task, filter) {
    const langs = visibleLangs(task, filter);
    if (!langs.length) return `<p class="muted">${labelFor('No language selected. Pick one above.', 'Yukarıdan bir dil seçin.')}</p>`;
    return `<div class="grid">${langs.map((id) => snippetCard(task, id)).join('')}</div>`;
  }

  function filterBar(task, filter) {
    const ids = Object.keys(task.snippets);
    const order = LANGUAGES.map((l) => l.id).filter((id) => ids.includes(id));
    const all = !filter || filter.size === 0;
    return `<div class="filterbar">
      <span class="k">${labelFor('only', 'filtre')}</span>
      <button class="chip ${all ? 'active' : ''}" data-act="filter" data-lang="all" aria-pressed="${all}" data-family="all">${tr ? `tümü (${ids.length})` : `all ${ids.length}`}</button>
      ${order.map((id) => `<button class="chip small ${filter && filter.has(id) ? 'active' : ''}" data-family="${esc(familyOf(id))}" data-act="filter" data-lang="${id}" aria-pressed="${!!(filter && filter.has(id))}">${esc(BY_ID[id].name)}</button>`).join('')}
      <span class="spacer"></span>
      <button class="btn ghost" data-act="copy-all" data-task="${task.id}">${labelFor('copy visible languages', 'görünen örnekleri kopyala')}</button>
    </div>`;
  }

  /* ------------------------------- views --------------------------------- */
  function viewAbout() {
    return `<h1>${labelFor('About POL &amp; sources', 'POL hakkında ve kaynaklar')}</h1>
      <p class="lede">${labelFor('POL is the bilingual programming foundations tool in the aserdargun.com learning system. It supports GPU study and broader software learning.', 'POL, aserdargun.com öğrenme sisteminin iki dilli programlama aracıdır. GPU çalışmalarını ve daha geniş kapsamlı yazılım eğitimini destekler.')}</p>
      <section class="panel"><h2>${labelFor('Your learning path', 'Öğrenme yolunuz')}</h2>
        <p>${labelFor('Compare types, memory, control flow and concurrency here, then try borrowing a ticket in Blood or running a kernel experiment.', 'Türleri, belleği, kontrol akışını ve eşzamanlılığı burada karşılaştırın. Ardından Blood’da bir bileti ödünç almayı deneyin veya bir çekirdek deneyi yapın.')}</p>
        <div class="hero-links"><a class="btn ghost" href="https://aserdargun.com/${tr ? 'tr/' : ''}">${labelFor('Portfolio &amp; learning map', 'Portföy ve öğrenme haritası')}</a><a class="btn ghost" href="https://aserdargun.com/bld/?lang=${tr ? 'tr' : 'en'}#ownership">${labelFor('BLD · Ownership in Blood', 'BLD · Blood’da sahiplik')}</a><a class="btn ghost" href="https://gpu.aserdargun.com/${tr ? '?lang=tr' : 'en/'}">${labelFor('GPU · compute foundations', 'GPU · Hesaplamanın temelleri')}</a><a class="btn ghost" href="https://gex.aserdargun.com/gex/anatomy?lang=${tr ? 'tr' : 'en'}">${labelFor('GEX · kernel experiments', 'GEX · Çekirdek deneyleri')}</a></div>
        <p class="small muted">${labelFor('These links describe a learning path. POL displays code and documented output; it does not execute programs or GPU kernels in your browser.', 'Bağlantılar bir öğrenme yolu sunar. POL, kodu ve belgelenmiş çıktıları gösterir. Tarayıcınızda program ya da GPU çekirdeği çalıştırmaz.')}</p></section>
      <section class="panel"><h2>${labelFor('Scope &amp; verification', 'Kapsam ve doğrulama')}</h2>
        <p>${tr
          ? `${stats.languages} dilde ${stats.tasks} görevi sınadık. ${stats.snippets} programın ${stats.executed} tanesi verilen girdilerle beklenen çıktıyı üretti.`
          : `We tested ${stats.tasks} tasks in ${stats.languages} languages. ${stats.executed} of ${stats.snippets} programs produced the expected output for the supplied inputs.`}</p>
        <p class="verification-total"><strong>${stats.executed} + ${stats.variants} = ${stats.executed + stats.variants}</strong> · ${labelFor('Published examples and additional input checks', 'Yayımlanan örnekler ve ek girdi sınamaları')}</p>
        <p>${labelFor('Open Additional checks on a card to see how the output changes. For each test, we change the input in a temporary copy, run it with the listed tool and compare the result with a separate calculation. The checks cover the inputs shown.', 'Çıktının nasıl değiştiğini görmek için karttaki Ek sınamalar bölümünü açın. Her sınamada geçici bir kopyadaki girdiyi değiştiriyor, programı belirtilen araçla çalıştırıyor ve sonucu ayrı bir hesaplamayla karşılaştırıyoruz. Doğrulama gösterilen girdileri kapsıyor.')}</p>
        <p>${labelFor('To repeat a check, save the code in an empty folder under the filename in the command. Use the tool and version listed below the output.', 'Bir örneği sınamak için kodu boş bir klasöre, komutta geçen dosya adıyla kaydedin. Çıktının altında belirtilen araç ve sürümle komutu çalıştırın.')}</p>
        <div class="tool-list">${LANGUAGES.map(({ id, name }) =>
          `<a href="#/language/${id}"><strong>${esc(name)}</strong><span class="badge ok">✓ ${tools[id].count}/${TASKS.length}</span><small>${toolLabel(id)}</small></a>`
        ).join('')}</div>
        <p>${labelFor('For console output we compare every line, allowing a final newline. For Soufflé we compare each file name and every tab-separated row, in any order. Effort scores are editorial estimates.', 'Konsol çıktısında her satırı karşılaştırıyoruz. Son satırın sonunda bir satır sonu karakteri olabilir. Soufflé için dosya adlarını ve sekmeyle ayrılan tüm satırları sıra gözetmeden karşılaştırıyoruz. Ek işlem puanları editoryal değerlendirmedir.')}</p>
        <p>${labelFor('The corpus is available offline. External portfolio links and official documentation require a connection.', 'Örnekler çevrimdışı okunabilir. Diğer uygulamalar ve resmî belgeler için bağlantı gerekir.')}</p></section>
      <section class="panel"><h2>${labelFor('Primary references', 'Birincil kaynaklar')}</h2><p>${labelFor('Original review on 21 September 2026. All code examples checked on 2 January 2027. Consult the matching runtime version when running an example.', 'İlk inceleme 21 Eylül 2026 tarihinde yapıldı. Tüm kod örnekleri 2 Ocak 2027 tarihinde sınandı. Çalıştırırken örneğe uygun sürümün belgelerine bakın.')}</p>
        <ul>${[
          ['https://developer.apple.com/documentation/xcode/writing-arm64-code-for-apple-platforms', labelFor('Apple · ARM64 calling conventions', 'Apple · ARM64 çağrı kuralları')],
          ['https://www.swi-prolog.org/pldoc/man?section=tabling', labelFor('SWI-Prolog · tabling on cyclic graphs', 'SWI-Prolog · Çevrimli graflarda sonuçları tabloya kaydetme')],
          ['https://www.swi-prolog.org/pldoc/man?predicate=thread_join/2', labelFor('SWI-Prolog · waiting for a thread', 'SWI-Prolog · İş parçacığını bekleme')],
          ['https://www.sqlite.org/cli.html', labelFor('SQLite · command-line parameters', 'SQLite · Komut satırı parametreleri')],
          ['https://souffle-lang.github.io/execute', labelFor('Soufflé · running a program', 'Soufflé · Program çalıştırma')],
          ['https://www.swi-prolog.org/pldoc/doc_for?object=(is)/2', labelFor('SWI-Prolog · arithmetic evaluation and input modes', 'SWI-Prolog · Aritmetik değerlendirme ve girdi kipleri')],
          ['https://learn.microsoft.com/en-us/dotnet/core/sdk/file-based-apps', labelFor('.NET 10 SDK · running a single C# file', '.NET 10 SDK · Tek bir C# dosyası çalıştırma')],
          ['https://souffle-lang.github.io/directives', labelFor('Soufflé · output files and delimiters', 'Soufflé · Çıktı dosyaları ve ayraçlar')],
          ['https://souffle-lang.github.io/tutorial', labelFor('Soufflé · arithmetic extensions and termination', 'Soufflé · Aritmetik uzantılar ve sonlanma')],
          ['https://ocaml.org/manual/5.3/lablexamples.html', labelFor('OCaml · optional and labelled arguments', 'OCaml · İsteğe bağlı ve etiketli argümanlar')],
          ['https://downloads.haskell.org/ghc/latest/docs/users_guide/using-warnings.html', labelFor('GHC · incomplete-pattern warnings', 'GHC · Eksik örüntü uyarıları')],
          ['https://github.com/anomalyco/blood/releases/tag/v0.0.30', labelFor('Blood 0.0.30 · compiler and release notes', 'Blood 0.0.30 · Derleyici ve sürüm notları')],
          ['https://github.com/anomalyco/blood/blob/v0.0.30/docs/guide/language.md', labelFor('Blood · types, functions and pattern matching', 'Blood · Türler, işlevler ve örüntü eşleme')],
          ['https://github.com/anomalyco/blood/blob/v0.0.30/docs/guide/ownership.md', labelFor('Blood · ownership and borrowing', 'Blood · Sahiplik ve ödünç alma')],
          ['https://github.com/anomalyco/blood/blob/v0.0.30/docs/guide/effects.md', labelFor('Blood · services and error handling', 'Blood · Hizmetler ve hata yönetimi')],
          ['https://github.com/anomalyco/blood/blob/v0.0.30/docs/guide/concurrency.md', labelFor('Blood · scoped tasks and scheduling', 'Blood · Görev kapsamı ve zamanlama')],
          ['https://doc.rust-lang.org/nomicon/what-unsafe-does.html', labelFor('Rust · safe and unsafe boundaries', 'Rust · Güvenli ve güvensiz kod sınırları')],
          ['https://docs.python.org/3/c-api/memory.html', labelFor('CPython · memory management', 'CPython · Bellek yönetimi')],
          ['https://www.sqlite.org/lang_expr.html', labelFor('SQLite · expression and NULL semantics', 'SQLite · İfadeler ve NULL anlamı')],
          ['https://eel.is/c++draft/variant.visit', labelFor('C++ working draft · variant visitation', 'C++ çalışma taslağı · Variant üzerinde gezinme')],
          ['https://souffle-lang.github.io/types', labelFor('Soufflé · records and algebraic data types', 'Soufflé · Kayıtlar ve cebirsel veri türleri')],
          ['https://www.swi-prolog.org/pldoc/man?section=threadcreate', labelFor('SWI-Prolog · thread APIs', 'SWI-Prolog · İş parçacığı API’leri')]
        ].map(([url, title]) => `<li><a href="${url}">${title}</a></li>`).join('')}</ul></section>
      <section class="panel"><h2>${labelFor('Further reading', 'Ek okumalar')}</h2><ul><li><a href="${labelFor('programming-languages.md', 'programming-languages.tr.md')}">${labelFor('Programming language catalog and dated ranking sources', 'Programlama dilleri kataloğu ve tarihli sıralama kaynakları')}</a></li><li><a href="${labelFor('cs-coverage-assessment.md', 'cs-coverage-assessment.tr.md')}">${labelFor('CS coverage: original ten-language assessment and current scope', 'Bilgisayar bilimi kapsamı, ilk on dilin değerlendirmesi ve güncel kapsam')}</a></li><li><a href="https://github.com/aserdargun/aserdargun-com/tree/main/apps/pol">${labelFor('Source repository and verification tools', 'Kaynak kod deposu ve doğrulama araçları')}</a></li></ul></section>`;
  }

  function viewScope() {
    return `
    <section class="hero">
      <h1>${labelFor('Coverage scope', 'Kapsam')}</h1>
      <p>${tr ? `POL, ${COVERED_LANGUAGES.length} dili bilgisayar biliminin ${SCOPE_RATINGS.reduce((n, g) => n + g.areas.length, 0)} alanında inceler. Katalog daha geniştir. Burada hangi dillerde örnek sunulduğunu ve hangi alanların neden dışarıda kaldığını görebilirsiniz.` : `POL covers ${COVERED_LANGUAGES.length} languages across ${SCOPE_RATINGS.reduce((n, g) => n + g.areas.length, 0)} computer-science areas. The catalog file lists a much wider index; this page is the reasoned view of what is actually runnable here, and what is deliberately left out.`}</p>
    </section>
    <section class="panel">
      <h2>${labelFor('What is runnable here', 'Kod örneği bulunan diller')}</h2>
      <p>${COVERED_LANGUAGES.join(' · ')}</p>
    </section>
    ${SCOPE_RATINGS.map((group) => `
    <section class="panel">
      <h2>${group.label} · ${group.areas.length} ${tr ? 'alan' : group.areas.length === 1 ? 'area' : 'areas'}</h2>
      <p>${group.areas.join(' · ')}</p>
    </section>`).join('')}
    <section class="panel">
      <h2>${labelFor('Deliberately out of scope', 'Kapsam dışında bırakılanlar')}</h2>
      <ul>${EXCLUDED_FAMILIES.map(([name, why]) => `<li><b>${name}</b> — ${why}</li>`).join('')}</ul>
    </section>
    <section class="panel">
      <h2>${labelFor('What this assessment is not', 'Değerlendirmenin sınırları')}</h2>
      <p>${SCOPE_CAVEAT}</p>
      <ul>
        <li><a href="${labelFor('programming-languages.md', 'programming-languages.tr.md')}">${labelFor('Full dated language catalog and ranking sources', 'Tarihli dil kataloğu ve sıralama kaynakları')}</a></li>
        <li><a href="${labelFor('cs-coverage-assessment.md', 'cs-coverage-assessment.tr.md')}">${labelFor('CS coverage assessment', 'Bilgisayar bilimi kapsam değerlendirmesi')}</a></li>
      </ul>
    </section>`;
  }

  function viewOverview() {
    const byGroup = {};
    TASKS.forEach((t) => { (byGroup[t.group] = byGroup[t.group] || []).push(t); });

    return `
    <section class="hero">
      <h1>${labelFor('Sixteen ways to write the same program', 'Aynı programı yazmanın 16 yolu')}</h1>
      <p class="lede">${labelFor('Pick a task and compare how sixteen languages solve it. Each example includes the code, the command to run it and the output we checked.', 'Bir görev seçin ve 16 dilin o görevi nasıl çözdüğünü karşılaştırın. Her örnekte kodu, çalıştırma komutunu ve doğruladığımız çıktıyı bulabilirsiniz.')}</p>
      <div class="stats">
        <div><b>${stats.languages}</b><span>${labelFor('languages', 'dil')}</span></div>
        <div><b>${stats.tasks}</b><span>${labelFor('tasks', 'görev')}</span></div>
        <div><b>${stats.snippets}</b><span>${labelFor('code examples', 'kod örneği')}</span></div>
        <div><b>${stats.executed}</b><span>${labelFor('run &amp; output-checked', 'çıktısı sınandı')}</span></div>
      </div>
      <div class="hero-links">
        <a class="btn" href="#/tasks">${labelFor('Start with the tasks', 'Görevlerle başla')}</a>
        <a class="btn ghost" href="#/concepts">${labelFor('The fundamentals', 'Temeller')}</a>
        <a class="btn ghost" href="#/matrix">${labelFor('Capability matrix', 'Özellik matrisi')}</a>
        <a class="btn ghost" href="#/compare">${labelFor('Compare languages', 'Dilleri karşılaştır')}</a>
      </div>
    </section>

    <section class="panel">
      <h2>${labelFor('How to read this', 'Nasıl incelemeli?')}</h2>
      <div class="three">
        <div>
          <h3>${labelFor('Similarities come first', 'Önce ortak noktalar')}</h3>
          <p>${labelFor('All sixteen languages have the same eight fundamentals: names, groupings, choices, repetition, abstraction, failure, I/O, and a translation step. Every task page states what the examples have in common before it shows what differs.', 'On altı dil sekiz temeli paylaşır. Adlandırma, gruplama, seçim, tekrar, soyutlama, hata, girdi ve çıktı ile çeviri adımlarını her görevde inceleyin. Önce ortak yönleri, ardından ayrıntılardaki farkları göreceksiniz.')}</p>
        </div>
        <div>
          <h3>${labelFor('Look for the design choices', 'Tasarım tercihlerini inceleyin')}</h3>
          <p>${labelFor('How do two workers add four numbers? Assembly uses shared memory. SQL and Datalog use Bash to start two processes and collect their subtotals.', 'İki işçi dört sayıyı nasıl toplar? Assembly ortak bellek kullanır. SQL ve Datalog örneklerinde ise iki süreci Bash başlatır. Ara toplamları sorgu veya kural birleştirir.')}</p>
          <a href="#/compare?langs=asm,sql,datalog&amp;task=concurrency">${labelFor('Compare the two workers', 'İki işçili çözümleri karşılaştır')} →</a>
        </div>
        <div>
          <h3>${labelFor('The code is real', 'Gerçek kod örnekleri')}</h3>
          <p>${tr
            ? `<span class="badge ok">✓ çalıştı</span> işaretli ${stats.executed} program, verilen girdilerle beklenen çıktıyı üretti.`
            : `The ${stats.executed} programs marked <span class="badge ok">✓ runs</span> produced the expected output for the supplied inputs.`}</p>
          <a href="#/about">${labelFor('See tools and versions', 'Araçları ve sürümleri gör')} →</a>
        </div>
      </div>
    </section>

    <section class="panel">
      <h2>${labelFor('The sixteen, in the order this app compares them', 'Karşılaştırma sırasıyla 16 dil')}</h2>
      <div class="lang-grid">
        ${LANGUAGES.map((l) => `
          <a class="lang-card" href="#/language/${l.id}" data-family="${esc(l.family)}">
            <div class="lang-top"><b>${esc(l.name)}</b><span class="year">${esc(String(l.year))}</span></div>
            <span class="fam">${esc(familyLabel(l.family))}</span>
            <p>${esc(l.tagline)}</p>
          </a>`).join('')}
      </div>
    </section>

    <section class="panel">
      <h2>${labelFor('The tasks', 'Görevler')}</h2>
      ${Object.entries(byGroup).map(([group, list]) => `
        <div class="group">
          <h3 class="group-title">${esc(group)}</h3>
          <ol class="task-list">
            ${list.map((t) => `<li>
              <a href="#/task/${t.id}">${esc(t.title)}</a>
              <span class="meta">${tr ? `${Object.keys(t.snippets).length} dil` : `${Object.keys(t.snippets).length} languages`}</span>
              <p>${esc(t.prompt)}</p>
            </li>`).join('')}
          </ol>
        </div>`).join('')}
    </section>`;
  }

  function viewTasks() {
    const byGroup = {};
    TASKS.forEach((t) => { (byGroup[t.group] = byGroup[t.group] || []).push(t); });
    return `<h1>${labelFor('Tasks', 'Görevler')}</h1>
      <p class="lede">${labelFor('Each of the thirteen tasks introduces one idea. Pick a task to see its solution in all sixteen languages.', 'On üç görevin her biri bir kavramı tanıtır. Bir görev seçerek on altı dildeki çözümünü inceleyin.')}</p>
      ${Object.entries(byGroup).map(([group, list]) => `
        <section class="panel">
          <h3 class="group-title">${esc(group)}</h3>
          ${list.map((t) => `
            <article class="task-card">
              <a class="task-title" href="#/task/${t.id}">${esc(t.title)}</a>
              <p class="prompt"><span class="k">${labelFor('do this', 'görev')}</span> ${esc(t.prompt)}</p>
              <p class="muted">${esc(t.takeaway.split('.')[0])}.</p>
              <div class="chips">${Object.keys(t.snippets).map((id) => chip(id, { small: true })).join('')}</div>
            </article>`).join('')}
        </section>`).join('')}`;
  }

  function viewTask(task, filter) {
    const langs = Object.keys(task.snippets);
    const siblings = TASKS;
    const idx = siblings.findIndex((t) => t.id === task.id);

    return `
    <nav class="crumbs">
      <a href="#/tasks">${labelFor('tasks', 'görev')}</a> <span class="sep">/</span> <span>${esc(task.group)}</span>
    </nav>
    <h1>${esc(task.title)}</h1>
    <div class="prompt-box"><span class="k">${labelFor('the task, stated once', 'ortak görev')}</span><p>${esc(task.prompt)}</p></div>
    <div class="two">
      <div class="panel"><h3>${labelFor('Why this task', 'Bu görev neden seçildi?')}</h3><p>${esc(task.why)}</p></div>
      <div class="panel accent"><h3>${labelFor('What it shows', 'Ne gösteriyor?')}</h3><p>${esc(task.takeaway)}</p></div>
    </div>
    ${filterBar(task, filter)}
    ${taskSnippetSection(task, filter)}
    <nav class="pager">
      ${idx > 0 ? `<a class="btn ghost" href="#/task/${siblings[idx - 1].id}">← ${esc(siblings[idx - 1].title)}</a>` : ''}
      ${idx < siblings.length - 1 ? `<a class="btn ghost" href="#/task/${siblings[idx + 1].id}">${esc(siblings[idx + 1].title)} →</a>` : ''}
    </nav>
    <p class="muted small">${tr ? `Bu görevin ${langs.length} dildeki çözümlerini yukarıdaki dil süzgeciyle karşılaştırabilirsiniz.` : `Use the language filter above to compare solutions in ${langs.length} languages.`}</p>`;
  }

  function viewLanguages() {
    return `<h1>${labelFor('Languages', 'Diller')}</h1>
      <p class="lede">${labelFor('Each profile answers the same twelve questions, so that the profiles can be compared rather than just read. The axes are shown in the same order for all sixteen.', 'Her dil profili aynı on iki soruya aynı sırayla yanıt verir. Böylece on altı dili ortak ölçütler üzerinden karşılaştırabilirsiniz.')}</p>
      <div class="lang-grid">
        ${LANGUAGES.map((l) => `
          <a class="lang-card" href="#/language/${l.id}" data-family="${esc(l.family)}">
            <div class="lang-top"><b>${esc(l.name)}</b><span class="year">${esc(String(l.year))}</span></div>
            <span class="fam">${esc(familyLabel(l.family))}</span>
            <p>${esc(l.tagline)}</p>
            <p class="muted small">${esc(l.paradigm.split('.')[0])}.</p>
          </a>`).join('')}
      </div>`;
  }

  function viewLanguage(l, _filter) {
    const axes = AXES.map((axis) => {
      let value = l[axis.key];
      if (Array.isArray(value)) value = value.map((v) => `<li>${esc(v)}</li>`).join('');
      else value = `<p>${esc(String(value))}</p>`;
      return `<div class="axis">
        <div class="axis-head"><span class="k">${esc(axis.label)}</span><span class="q">${esc(axis.q)}</span></div>
        ${Array.isArray(l[axis.key]) ? `<ul>${value}</ul>` : value}
      </div>`;
    }).join('');

    const peers = l.id === 'blood' ? ['rust', 'go'] : [l.id === 'python' ? 'rust' : 'python'];
    const peerNames = peers.map(id => BY_ID[id].name).join(tr ? ' ve ' : ' and ');
    const tasksWith = TASKS.filter((t) => t.snippets[l.id]);
    const efforts = tasksWith.map((t) => t.snippets[l.id].effort).filter(Boolean);
    const avg = efforts.length ? (efforts.reduce((a, b) => a + b, 0) / efforts.length) : 0;

    return `
    <nav class="crumbs"><a href="#/languages">${labelFor('languages', 'dil')}</a> <span class="sep">/</span> <span>${esc(l.name)}</span></nav>
    <h1>${esc(l.name)} <span class="fam-pill" data-family="${esc(l.family)}">${esc(familyLabel(l.family))}</span></h1>
    <p class="lede">${esc(l.tagline)}</p>
    <div class="stats small">
      <div><b>${esc(String(l.year))}</b><span>${labelFor('first appeared', 'ilk kez')}</span></div>
      <div><b>${esc(l.creator)}</b><span>${labelFor('origin', 'geliştiren')}</span></div>
      <div><b>${avg.toFixed(1)} / 5</b><span>${labelFor('average ceremony in this app', 'ortalama ek işlem düzeyi')}</span></div>
      <div><b>${tools[l.id].count}/${TASKS.length}</b><span>${labelFor('output checks passed', 'çıktısı doğrulandı')}</span></div>
    </div>
    <div class="hero-links">
      <a class="btn ghost" href="#/compare?langs=${[l.id, ...peers].join(',')}">${tr ? `${esc(peerNames)} ile karşılaştır` : `Compare with ${esc(peerNames)}`}</a>
    </div>
    <div class="two">
      <div class="panel"><h3>${labelFor('Notice this first', 'Önce buna dikkat edin')}</h3><p>${esc(l.notice)}</p></div>
      <div class="panel"><h3>${labelFor('Lineage', 'Köken')}</h3><p>${esc(l.lineage)}</p></div>
    </div>
    <section class="panel">
      <h2>${labelFor('The twelve axes', 'On iki karşılaştırma boyutu')}</h2>
      <div class="axis-grid">${axes}</div>
    </section>
    <section class="panel">
      <h2>${tr ? `Tüm görevlerde ${esc(l.name)}` : `${esc(l.name)} on each task`}</h2>
      <div class="grid">
        ${tasksWith.map((t) => snippetCard(t, l.id)).join('')}
      </div>
    </section>`;
  }

  function viewConcepts() {
    return `<h1>${labelFor('Fundamentals', 'Temeller')}</h1>
      <p class="lede">${labelFor('Eleven concepts that every language in this app has to answer, plus the list of the eight things they all share. Each concept states what is common first, then lays out the real positions languages take.', 'Dillerin paylaştığı sekiz temeli ve her dilin ele aldığı kavramları inceleyin. Her başlık önce ortak noktaları, ardından dillerin benimsediği farklı yaklaşımları gösterir.')}</p>
      <div class="grid">
        ${CONCEPTS.map((c) => `
          <a class="concept-card" href="#/concept/${c.id}">
            <b>${esc(c.title)}</b>
            <p>${esc(c.tagline)}</p>
            <span class="meta">${tr ? `${c.differs.length} farklılık boyutu` : `${c.differs.length} axes of difference`}</span>
          </a>`).join('')}
      </div>`;
  }

  function viewConcept(c) {
    return `
    <nav class="crumbs"><a href="#/concepts">${labelFor('fundamentals', 'temeller')}</a> <span class="sep">/</span> <span>${esc(c.title)}</span></nav>
    <h1>${esc(c.title)}</h1>
    <p class="lede">${esc(c.tagline)}</p>
    <section class="panel accent">
      <h2>${labelFor('What the examples have in common', 'Örneklerin ortak noktaları')}</h2>
      <ul class="same">${c.same.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
    </section>
    ${c.differs.map((d) => `
      <section class="panel">
        <h2>${esc(d.axis)}</h2>
        <div class="positions">
          ${d.positions.map((p) => `
            <div class="position">
              <div class="pos-label">${esc(p.label)}</div>
              <div class="chips">${p.langs.map((id) => chip(id, { small: true })).join('')}</div>
              ${p.note ? `<p class="muted small">${esc(p.note)}</p>` : ''}
            </div>`).join('')}
        </div>
      </section>`).join('')}`;
  }

  function viewMatrix() {
    const cell = (row, langId) => {
      const v = row.cells[langId] || 'n';
      const note = (row.notes && row.notes[langId]) ? ' — ' + row.notes[langId] : '';
      const label = `${BY_ID[langId] ? BY_ID[langId].name : langId}: ${MATRIX_LEGEND[v]}${note}`;
      return `<td class="cell ${v}" title="${esc(label)}"><a href="#/language/${langId}" aria-label="${esc(row.capability + ": " + label)}">${v === 'y' ? '●' : v === 'p' ? '◐' : v === 'n' ? '○' : '—'}</a></td>`;
    };
    return `<h1>${labelFor('Capability matrix', 'Özellik matrisi')}</h1>
      <p class="lede">${tr ? `${MATRIX.length} özelliği ${LANGUAGES.length} dilde karşılaştırın. Hücrelere odaklanarak veya imleci üzerlerine getirerek notları okuyun. Hücreyi seçince dil profili açılır. Her dil farklı tercihler yapar. Değerlendirmeler seçilen lehçe ve uygulamalar içindir, performansı ölçmez.` : `${MATRIX.length} capabilities against ${LANGUAGES.length} languages. Each cell links to its language profile; focus or hover for its note.
      The point of this table is that no column is all dots: languages make different trade-offs. Ratings describe the selected dialects and implementations; they are not performance scores.`}</p>
      <div class="legend">
        ${Object.entries(MATRIX_LEGEND).map(([k, v]) => `<span class="legend-item"><i class="cell ${k}">${k === 'y' ? '●' : k === 'p' ? '◐' : k === 'n' ? '○' : '—'}</i>${esc(v)}</span>`).join('')}
      </div>
      <div class="matrix-wrap">
        <table class="matrix">
          <thead><tr><th class="cap">${labelFor('capability', 'özellik')}</th>${LANGUAGES.map((l) => `<th data-family="${esc(l.family)}">${esc(l.name)}</th>`).join('')}</tr></thead>
          <tbody>
            ${MATRIX.map((row) => `<tr><th class="cap"><span>${esc(row.capability)}</span><small>${esc(row.why)}</small></th>${LANGUAGES.map((l) => cell(row, l.id)).join('')}</tr>`).join('')}
          </tbody>
        </table>
      </div>
      <section class="panel">
        <h2>${labelFor('The reasons, row by row', 'Her özellik için gerekçeler')}</h2>
        ${MATRIX.map((row) => `
          <div class="axis">
            <div class="axis-head"><span class="k">${esc(row.capability)}</span><span class="q">${esc(row.why)}</span></div>
            <ul>${LANGUAGES.filter((l) => row.notes && row.notes[l.id]).map((l) =>
              `<li><b>${esc(l.name)}</b> — ${esc(row.notes[l.id])}</li>`).join('')}</ul>
          </div>`).join('')}
      </section>`;
  }

  function viewCompare(params) {
    const picks = comparePicks(params);
    const options = (sel) => LANGUAGES.map((l) =>
      `<option value="${l.id}"${sel === l.id ? ' selected' : ''}>${esc(l.name)}</option>`).join('');

    const rows = AXES.map((axis) => `
      <tr><th scope="row">${esc(axis.label)}</th>${picks.map((id) => {
        let v = BY_ID[id][axis.key];
        if (Array.isArray(v)) v = v.join(' · ');
        return `<td><strong class="axis-language" aria-hidden="true">${esc(BY_ID[id].name)}</strong>${esc(String(v))}</td>`;
      }).join('')}</tr>`).join('');

    const shared = TASKS.filter((t) => picks.every((id) => t.snippets[id]));
    const selected = shared.find(t => t.id === params.get('task'));
    const axes = `<section class="panel">
        <h2>${labelFor('The twelve axes, side by side', 'On iki boyut yan yana')}</h2>
        <div class="matrix-wrap"><table class="axes-table">
          <thead><tr><th>${labelFor('axis', 'boyut')}</th>${picks.map((id) => `<th>${esc(BY_ID[id].name)}</th>`).join('')}</tr></thead>
          <tbody>${rows}</tbody>
        </table></div>
      </section>`;
    const examples = `<section class="panel">
        <h2>${labelFor('Same task, side by side', 'Aynı görevin farklı çözümleri')}</h2>
        ${selected ? '' : `<p class="muted">${tr ? `${shared.length} görevin çözümlerini seçtiğiniz ${picks.length} dilde karşılaştırın.` : `Compare ${shared.length} tasks across the ${picks.length} selected languages.`}</p>`}
        ${(selected ? [selected] : shared).map((t) => `
          <div class="compare-task">
            <h3><a href="#/task/${t.id}?langs=${picks.join(',')}">${esc(t.title)}</a></h3>
            <p class="prompt"><span class="k">${labelFor('do this', 'görev')}</span> ${esc(t.prompt)}</p>
            <div class="compare-row">${picks.map((id) => snippetCard(t, id)).join('')}</div>
          </div>`).join('')}
      </section>`;

    return `<h1>${labelFor('Compare', 'Karşılaştır')}</h1>
      <p class="lede">${labelFor('Choose two or three languages. Pick a task to see its code and output first, or keep all tasks to start with the twelve comparison axes.', 'İki veya üç dil seçin. Bir görev seçerseniz önce o görevin kodunu ve çıktısını görürsünüz. Tüm görevleri seçerseniz karşılaştırma on iki boyutla başlar.')}</p>
      <div class="controls">
        <label>${labelFor('first', 'ilk dil')} <select data-act="compare-slot" data-slot="0">${options(picks[0])}</select></label>
        <label>${labelFor('second', 'ikinci dil')} <select data-act="compare-slot" data-slot="1">${options(picks[1])}</select></label>
        <label>${labelFor('third', 'üçüncü dil')} <select data-act="compare-slot" data-slot="2"><option value="">—</option>${options(picks[2])}</select></label>
        <label>${labelFor('task', 'görev')}
          <select data-act="compare-task">
            <option value="">${labelFor('All tasks', 'Tüm görevler')}</option>
            ${shared.map((t, i) => `<option value="${t.id}"${t === selected ? ' selected' : ''}>${i + 1} · ${esc(t.title)}</option>`).join('')}
          </select>
        </label>
      </div>
      ${selected ? examples + axes : axes + examples}`;
  }

  function viewSearch(query) {
    const fold = value => value.toLowerCase().replaceAll('ı', 'i').normalize('NFD').replace(/\p{Mark}/gu, '');
    const q = fold((query || '').trim());
    if (!q) return `<h1>${labelFor('Search', 'Ara')}</h1><p class="lede">${labelFor('Type in the box above. Searches every snippet, note, run command, task, language profile and concept.', 'Yukarıdaki kutuyu kullanarak kod, not, komut, görev, dil profili ve kavramlarda arayın.')}</p>`;
    const hits = [];
    const push = (title, sub, href) => hits.push({ title, sub, href });

    // Keep English terms and bookmarked searches usable in the Turkish view.
    const searchable = item => fold(JSON.stringify(item) + (tr ? JSON.stringify(original.get(item)) : ''));
    const snippetText = (t, s) => [s.code, s.note, s.run, s.expect, t.title, t.prompt, t.why, t.takeaway].join('\n');
    TASKS.forEach((t) => {
      Object.entries(t.snippets).forEach(([lang, s]) => {
        const haystack = fold(snippetText(t, s) + (tr ? '\n' + snippetText(original.get(t), original.get(s)) : ''));
        if (haystack.includes(q)) {
          const lines = (s.code || '').split('\n').filter((l) => fold(l).includes(q));
          push(`${t.title} — ${BY_ID[lang] ? BY_ID[lang].name : lang}`,
               lines.length ? lines.slice(0, 3).join(' / ') : s.note,
               `#/task/${t.id}?langs=${lang}`);
        }
      });
    });
    CONCEPTS.forEach((c) => {
      const haystack = searchable(c);
      if (haystack.includes(q)) push(`${labelFor('Fundamental', 'Temel kavram')} · ${c.title}`, c.tagline, `#/concept/${c.id}`);
    });
    LANGUAGES.forEach((l) => {
      if (searchable(l).includes(q)) push(`${labelFor('Language', 'Dil')} · ${l.name}`, l.tagline, `#/language/${l.id}`);
    });

    return `<h1>${labelFor('Search', 'Ara')}</h1>
      <p class="lede">${tr ? `“${esc(query)}” için <b>${hits.length}</b> eşleşme.` : `<b>${hits.length}</b> matches for “${esc(query)}”.`}</p>
      <div class="grid">
        ${hits.map((h) => `<a class="concept-card" href="${h.href}">
          <b>${esc(h.title)}</b><p class="muted small">${esc(String(h.sub).slice(0, 220))}</p></a>`).join('')}
      </div>`;
  }

  function viewNotFound(route) {
    return `<h1>${labelFor('Not found', 'Bulunamadı')}</h1><p class="lede">${tr ? `<code>${esc(route)}</code> adresinde içerik yok.` : `Nothing is at <code>${esc(route)}</code>.`}</p>
      <p><a class="btn" href="#/">${labelFor('Back to the overview', 'Genel bakışa dön')}</a></p>`;
  }

  /* ------------------------------ routing -------------------------------- */
  const filters = {};
  function comparePicks(params) {
    const picks = [...new Set((params.get('langs') || 'python,rust').split(',').filter((id) => BY_ID[id]))].slice(0, 3);
    for (const id of ['python', 'rust']) {
      if (picks.length < 2 && !picks.includes(id)) picks.push(id);
    }
    return picks;
  }

  function parseHash() {
    const raw = (location.hash || '#/').replace(/^#/, '');
    const [path, query] = raw.split('?');
    const parts = path.split('/').filter(Boolean);
    return { parts, params: new URLSearchParams(query || '') };
  }

  /* The route the page is currently showing, as "section/id". render() compares
   * against it to decide whether focus has to follow: see the end of the body. */
  let renderedRoute = null;

  function render() {
    const { parts, params } = parseHash();
    const view = parts[0] || '';
    let html;

    if (!view) html = viewOverview();
    else if (view === 'tasks') html = viewTasks();
    else if (view === 'task') {
      const t = TASK_BY_ID[parts[1]];
      if (t) filters[t.id] = new Set((params.get('langs') || '').split(',').filter((id) => BY_ID[id]));
      html = t ? viewTask(t, filters[t.id]) : viewNotFound(parts.join('/'));
    } else if (view === 'languages') html = viewLanguages();
    else if (view === 'language') {
      const l = BY_ID[parts[1]];
      html = l ? viewLanguage(l) : viewNotFound(parts.join('/'));
    } else if (view === 'concepts') html = viewConcepts();
    else if (view === 'concept') {
      const c = CONCEPTS.find((x) => x.id === parts[1]);
      html = c ? viewConcept(c) : viewNotFound(parts.join('/'));
    } else if (view === 'matrix') html = viewMatrix();
    else if (view === 'compare') html = viewCompare(params);
    else if (view === 'scope') html = viewScope();
    else if (view === 'about') html = viewAbout();
    else if (view === 'search') html = viewSearch(params.get('q') || '');
    else html = viewNotFound(parts.join('/'));

    const app = document.getElementById('app');
    const active = view === 'compare' && app.querySelector('select:focus');
    app.innerHTML = html;
    if (active) {
      const selector = active.hasAttribute('data-slot') ? '[data-slot="' + active.dataset.slot + '"]' : '[data-act="compare-task"]';
      app.querySelector(selector)?.focus({ preventScroll: true });
    }
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
    document.querySelectorAll('.nav a').forEach((a) => {
      const section = { task: 'tasks', language: 'languages', concept: 'concepts' }[view] || view;
      const active = a.getAttribute('href') === '#/' + section;
      a.classList.toggle('active', active);
      if (active) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    const input = document.getElementById('search-input');
    if (input && view === 'search') input.value = params.get('q') || '';
    document.title = labelFor(TITLE, 'POL - Programlama Dilleri');

    /* A route change replaces the whole of #app, so whatever held focus — a
     * link inside the view the user just left — is destroyed with it. The
     * browser then drops focus to <body>, which is invisible to a screen
     * reader and sends the next Tab from the top of the document instead of
     * from the new view. Moving focus to #app (tabindex="-1", and already the
     * skip link's target) is the same handoff a full page load performs.
     *
     * It is gated on the route actually changing, because render() is also
     * called on every keystroke of the live search box. Yanking focus there
     * would steal the caret out of the field the user is typing into on the
     * first character, so only a genuine navigation moves focus. */
    const route = parts.join('/');
    if (renderedRoute !== null && renderedRoute !== route) app.focus();
    renderedRoute = route;
  }

  /* ------------------------------ actions -------------------------------- */
  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const area = document.createElement('textarea');
      area.value = text;
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(area);
      return ok;
    }
  }

  function toast(message) {
    const el = document.getElementById('toast');
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(el._timer);
    el._timer = setTimeout(() => el.classList.remove('show'), 1600);
  }

  document.addEventListener('click', (event) => {
    if (event.target.closest('.skip-link')) {
      event.preventDefault();
      document.getElementById('app').focus();
      return;
    }
    const target = event.target.closest('[data-act]');
    if (!target) return;
    const act = target.dataset.act;

    if (act === 'copy' || act === 'copyrun') {
      const snip = SNIPPETS[target.dataset.snip];
      if (!snip) return;
      copyText(act === 'copy' ? snip.code : snip.run).then((ok) =>
        toast(ok ? (act === 'copy' ? labelFor('code copied', 'Kod kopyalandı') : labelFor('command copied', 'Komut kopyalandı')) : labelFor('copy failed', 'Kopyalama başarısız')));
      event.preventDefault();
      return;
    }

    if (act === 'copy-all') {
      const task = TASK_BY_ID[target.dataset.task];
      const langs = visibleLangs(task, filters[task.id]);
      const text = langs.map((id) => {
        const s = task.snippets[id];
        const name = BY_ID[id] ? BY_ID[id].name : id;
        return `/* ${name} — ${s.file} */\n${s.code}`;
      }).join('\n\n');
      copyText(text).then((ok) => toast(ok ? (tr ? `${langs.length} örnek kopyalandı` : `copied ${langs.length} examples`) : labelFor('copy failed', 'Kopyalama başarısız')));
      event.preventDefault();
      return;
    }

    if (act === 'filter') {
      const { parts } = parseHash();
      const taskId = parts[1];
      const lang = target.dataset.lang;
      if (lang === 'all') delete filters[taskId];
      else {
        const set = filters[taskId] || new Set();
        if (set.has(lang)) set.delete(lang); else set.add(lang);
        if (set.size) filters[taskId] = set; else delete filters[taskId];
      }
      const selected = filters[taskId];
      location.hash = `#/task/${taskId}${selected && selected.size ? '?langs=' + [...selected].join(',') : ''}`;
      return;
    }

    if (act === 'theme') {
      const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem('pl-theme', next); } catch { /* storage is optional */ }
      return;
    }

    if (act === 'cell') {
      location.hash = `#/language/${target.dataset.lang}`;
    }
  });

  document.addEventListener('change', (event) => {
    const sel = event.target.closest('[data-act="compare-slot"], [data-act="compare-task"]');
    if (!sel) return;
    const picked = [...document.querySelectorAll('[data-act="compare-slot"]')].map(el => el.value).filter(Boolean);
    const task = document.querySelector('[data-act="compare-task"]').value;
    const next = `#/compare?langs=${picked.join(',')}${task ? '&task=' + task : ''}`;
    if (next !== location.hash) location.hash = next;
    else render();
  });

  document.addEventListener('keydown', (event) => {
    const typing = /input|textarea|select/i.test((document.activeElement || {}).tagName || '');
    if (event.key === '/' && !typing) {
      event.preventDefault();
      document.getElementById('search-input').focus();
    } else if (event.key === 'Escape' && typing) {
      document.activeElement.blur();
    }
  });

  const searchInput = document.getElementById('search-input');
  searchInput.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    const q = searchInput.value.trim();
    location.hash = q ? `#/search?q=${encodeURIComponent(q)}` : '#/';
  });
  searchInput.addEventListener('input', () => {
    if (parseHash().parts[0] === 'search') {
      const q = searchInput.value.trim();
      history.replaceState(null, '', q ? `#/search?q=${encodeURIComponent(q)}` : '#/search');
      render();
    }
  });

  window.addEventListener('hashchange', render);

  try {
    const theme = localStorage.getItem('pl-theme');
    if (['dark', 'light'].includes(theme)) document.documentElement.dataset.theme = theme;
  } catch { /* the run already reported the failure */ }
  render();
})();
