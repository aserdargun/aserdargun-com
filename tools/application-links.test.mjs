import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { applicationLocaleRoutes, applicationUrl } from './application-links.mjs';
import { systemFocusApplications } from './system-focus.mjs';

const data = JSON.parse(await readFile(new URL('../data/living-system.json', import.meta.url), 'utf8'));
const applications = systemFocusApplications(data.applications);

test('every diagram and catalog application has an explicit language route', () => {
  assert.deepEqual(Object.keys(applicationLocaleRoutes).sort(), applications.map(app => app.code).sort());
});

test('English and Turkish entry routes bypass the destination default language', () => {
  const paths = { llm: ['/en/', '/tr/'], aos: ['/en/', '/tr/'], lcl: ['/en/', '/tr/'], gpu: ['/en/', '/?lang=tr'],
    ...Object.fromEntries(['aia', 'cpu', 'vis', 'cvl', 'ilm', 'tsf', 'aud', 'lha', 'dlm', 'rlv', 'vla'].map(code => [code, ['/?lang=en', '/?lang=tr']])),
    cld: ['/?lang=en', '/?lang=tr'], dpl: ['/?lang=en', '/?lang=tr'], cul: ['/?lang=en', '/?lang=tr'], mem: ['/?lang=en', '/?lang=tr'],
    bee: ['/?lang=en', '/?lang=tr'], dtr: ['/?lang=en', '/?lang=tr'], gex: ['/anatomy?lang=en', '/anatomy?lang=tr'] };
  for (const [code, [en, tr]] of Object.entries(paths)) {
    const app = applications.find(app => app.code === code);
    assert.equal(applicationUrl(app, 'en'), `https://aserdargun.com/${code}${en}`);
    assert.equal(applicationUrl(app, 'tr'), `https://aserdargun.com/${code}${tr}`);
  }
});

for (const locale of ['en', 'tr']) {
  test(`${locale}: generated diagram, catalog and experiment links preserve the selected language`, async () => {
    const prefix = locale === 'tr' ? 'tr/' : '';
    for (const path of [`${prefix}index.html`, `${prefix}applications/index.html`]) {
      const source = await readFile(new URL(`../${path}`, import.meta.url), 'utf8');
      const html = source.match(/<main\b[\s\S]*?<\/main>/)?.[0] ?? "";
      const links = [...html.matchAll(/href="(https:\/\/aserdargun\.com\/([a-z]{3})\/[^\"]*)"/g)].filter(([, , code]) => Object.hasOwn(applicationLocaleRoutes, code));
      assert.ok(links.length >= 30);
      for (const [, href, code] of links) assert.equal(href, applicationUrl(applications.find(app => app.code === code), locale), `${path}: ${code}`);
    }
  });
}

test('every catalog entry provides two distinct locale destinations', () => {
  for (const app of applications) {
    assert.deepEqual([...app.languages].sort(), ['en', 'tr'], app.code);
    assert.notEqual(applicationUrl(app, 'en'), applicationUrl(app, 'tr'), app.code);
  }
});

test('WFM links to the local JEPA lesson in the selected language', async () => {
  const app = applications.find(item=>item.code==='jpa');
  assert.equal(app.parentApp,'wfm');
  for(const [prefix,locale] of [['','en'],['tr/','tr']]){
    const target = 'https://aserdargun.com/jpa/?lang='+locale;
    assert.equal(applicationUrl(app,locale),target);
    for (const section of ['', 'applications/', 'journey/', 'memory/']) {
      const html = await readFile(new URL('../'+prefix+section+'index.html',import.meta.url),'utf8');
      assert.ok(html.includes('href="'+target+'"'),prefix+section);
      assert.doesNotMatch(html,/https:\/\/jpa\.aserdargun\.com/);
    }
  }
});

test('LHA connects both agent views, the catalog and the handover path in both languages', async () => {
  const byCode = code => applications.find(app => app.code === code);
  const lab = byCode('lha');
  assert.equal(lab.parentApp, 'hns');
  assert.equal(lab.portfolioLayer, 'agent-system');
  assert.deepEqual(lab.upstreamApps, ['hns','arl','mem','dpl']);
  assert.deepEqual(lab.downstreamApps, ['evl']);
  for (const code of lab.upstreamApps) assert.ok(byCode(code).downstreamApps.includes('lha'));
  assert.ok(byCode('evl').upstreamApps.includes('lha'));
  for (const locale of ['en', 'tr']) {
    const prefix = locale === 'tr' ? 'tr/' : '';
    const load = folder => readFile(new URL('../'+prefix+folder+'index.html', import.meta.url),'utf8');
    const href = 'href="' + applicationUrl(lab, locale) + '"';
    const home = await load('');
    for (const view of ['learning', 'flow']) {
      const links = home.match(new RegExp('<a [^>]*data-'+view+'-app="lha"[^>]*>', 'g'));
      assert.equal(links?.length, 1);
      assert.ok(links[0].includes(href) && links[0].includes('data-learning-parent="hns"'));
    }
    assert.match(home, /data-topic="agents"(?:(?!data-topic=)[\s\S])*data-learning-app="lha"/);
    const row = (await load('applications/')).match(/<tr [^>]*data-app-code="lha"[\s\S]*?<\/tr>/)?.[0];
    assert.ok(row?.includes(href) && row.includes('data-app-parent="hns"'));
    for (const phrase of ['vardiya','uzun süreli görev','long horizon','shift handover']) assert.ok(row.includes(phrase));
    for (const path of ['journey/', 'memory/']) assert.ok((await load(path)).includes(href));
  }
});

test('VLA connects both robotics views, the vision chain and the bilingual directory without an EVL hit', async () => {
  const byCode = code => applications.find(app => app.code === code);
  const lab = byCode('vla');
  assert.equal(lab.parentApp, 'eng');
  assert.equal(lab.portfolioLayer, 'physical-ai');
  for (const [from, to] of [['cvl','wml'], ['wml','vla'], ['cvl','vla'], ['pdt','vla'], ['vla','hex']]) {
    assert.ok(byCode(from).downstreamApps.includes(to));
    assert.ok(byCode(to).upstreamApps.includes(from));
  }
  for (const locale of ['en', 'tr']) {
    const prefix = locale === 'tr' ? 'tr/' : '';
    const load = folder => readFile(new URL('../'+prefix+folder+'index.html', import.meta.url), 'utf8');
    const href = 'href="' + applicationUrl(lab, locale) + '"';
    const home = await load('');
    for (const view of ['learning', 'flow']) {
      const links = home.match(new RegExp('<a [^>]*data-'+view+'-app="vla"[^>]*>', 'g'));
      assert.equal(links?.length, 1);
      assert.ok(links[0].includes(href) && links[0].includes('data-learning-parent="eng"'));
    }
    assert.match(home, /data-topic="twins"(?:(?!data-topic=)[\s\S])*data-learning-app="vla"/);
    const table = await load('applications/');
    const rows = [...table.matchAll(/<tr [^>]*data-app-code="(\w+)"[^>]*>([\s\S]*?)<\/tr>/g)];
    // Match textContent semantics, including hidden search aliases and no implicit
    // space at cell boundaries. "evl" followed directly by "AI" used to match.
    const hits = rows.filter(([, , markup]) => /vla/i.test(markup.replace(/<[^>]+>/g, '')));
    assert.deepEqual(hits.map(([, code]) => code), ['vla']);
    assert.ok(hits[0][2].includes(href));
    for (const term of ['vision language action','görme dil eylem','manometre','sanal robot']) {
      assert.ok(hits[0][2].includes(term));
    }
    for (const folder of ['journey/', 'memory/']) assert.ok((await load(folder)).includes(href));
  }
});

test('AUD connects the twin, speech and evaluation lessons in the two site languages', async () => {
  const byCode = code => applications.find(app => app.code === code);
  const lab = byCode('aud');
  assert.equal(lab.parentApp, 'itl');
  assert.equal(lab.portfolioLayer, 'physical-ai');
  assert.deepEqual(lab.upstreamApps, ['itl','pdt','tsf','jpa','arl','evl']);
  for (const code of lab.upstreamApps) assert.ok(byCode(code).downstreamApps.includes('aud'));
  const { directory } = await import('../app-directory.js');
  for (const locale of ['tr','en']) {
    const prefix = locale === 'tr' ? 'tr/' : '';
    const load = folder => readFile(new URL('../'+prefix+folder+'index.html',import.meta.url),'utf8');
    const href = 'href="' + applicationUrl(lab, locale) + '"';
    const home = await load('');
    for (const view of ['learning','flow']) {
      const links = home.match(new RegExp('<a [^>]*data-'+view+'-app="aud"[^>]*>', 'g'));
      assert.equal(links?.length, 1);
      assert.ok(links[0].includes(href) && links[0].includes('data-learning-parent="itl"'));
    }
    assert.match(home, /data-topic="twins"(?:(?!data-topic=)[\s\S])*data-learning-app="aud"/);
    const row = (await load('applications/')).match(/<tr [^>]*data-app-code="aud"[\s\S]*?<\/tr>/)?.[0];
    assert.ok(row?.includes(href));
    for (const term of ['P-101','insan sesi','machine sound','STT','TTS','vibration','titreşim','Audio-JEPA']) {
      assert.ok(row.includes(term) && directory.aud.searchTerms.includes(term));
    }
    for (const folder of ['journey/','memory/']) assert.ok((await load(folder)).includes(href));
  }
});
