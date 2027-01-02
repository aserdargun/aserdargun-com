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
    ...Object.fromEntries(['aia', 'cpu', 'vis', 'cvl', 'ilm', 'tsf'].map(code => [code, ['/?lang=en', '/?lang=tr']])),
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
