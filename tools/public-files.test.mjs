import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { buildPublicSite, isPublicFile } from './public-files.mjs';

test('public file boundary permits public routes and rejects internal and ambiguous paths', () => {
  for (const file of ['index.html','tr/index.html','tr/applications/index.html','now/archive/2026-W34/index.html','images/career/08-ai-engineer.webp','fonts/inter-var-latin.woff2','schemas/aserdargun-app.schema.json']) assert.equal(isPublicFile(file),true,file);
  for (const file of ['.git/config','data/private-applications.json','tools/serve.mjs','package.json','README.md','projects/stage-1-frontend-foundations/index.html','tr/.env','images/.private/photo.png','images/../index.html','/index.html','images/secret.json','images/config.js','tr//index.html','tr\\index.html']) assert.equal(isPublicFile(file),false,file);
});

test('artifact excludes private files and symlinks, preserves public bytes, and removes stale output', async t => {
  const root = await mkdtemp(path.join(tmpdir(),'public-artifact-'));
  t.after(()=>rm(root,{recursive:true,force:true}));
  const fixtures = {'index.html':'<main>Public</main>','tr/index.html':'<main>Türkçe</main>','images/public.svg':'<svg/>','data/private-applications.json':'private fixture','images/.private/hidden.svg':'private fixture','images/source.js':'internal source','.site-dist/stale.txt':'stale'};
  for (const [file, content] of Object.entries(fixtures)) {await mkdir(path.dirname(path.join(root,file)),{recursive:true});await writeFile(path.join(root,file),content);}
  await symlink(path.join(root,'data/private-applications.json'),path.join(root,'images/private.svg'));
  const artifact = await buildPublicSite(root);
  assert.deepEqual(artifact.files,['images/public.svg','index.html','tr/index.html']);
  for (const file of artifact.files) assert.equal(await readFile(path.join(artifact.output,file),'utf8'),fixtures[file]);
  for (const file of ['images/private.svg','images/source.js','images/.private/hidden.svg','data/private-applications.json','stale.txt']) await assert.rejects(stat(path.join(artifact.output,file)),{code:'ENOENT'});
});

test('the JPA release is pinned, complete, and isolated from source files', async () => {
  const { createHash } = await import('node:crypto');
  const { fileURLToPath } = await import('node:url');
  const { publicFiles } = await import('./public-files.mjs');
  const { readJpaRelease } = await import('./portal-release.mjs');
  const root = fileURLToPath(new URL('../',import.meta.url));
  const snapshot = name => readFile(path.join(root,'jpa',name));
  const catalog = JSON.parse(await readFile(path.join(root,'data/living-system.json')));
  const app = catalog.applications.find(item=>item.code==='jpa');
  const release = JSON.parse(await snapshot('release.json'));
  assert.equal(app.address,'https://aserdargun.com/jpa/');
  assert.equal(app.repository,'https://github.com/'+release.repository+'/tree/main/apps/jpa');
  assert.equal(app.releaseSha,release.commit);
  const paths = (await publicFiles(root)).filter(p=>p.startsWith('jpa/')).map(p=>p.slice(4));
  assert.deepEqual(paths,[...Object.keys(release.files),'release.json'].sort());
  for(const [name,file] of Object.entries(release.files)){
    const content = await snapshot(name);
    assert.equal(content.byteLength,file.bytes);
    assert.equal(createHash('sha256').update(content).digest('hex'),file.sha256);
  }
  const html = (await snapshot('index.html')).toString();
  for (const [,file] of html.matchAll(/(?:src|href)="\/jpa\/([^"]+)"/g)) assert.ok(paths.includes(file),file);
  for (const file of ['jpa/.env','jpa/src/main.tsx','jpa/package.json','jpa/assets/private.js','jpa/../data/private-applications.json']) assert.equal(isPublicFile(file),false);
  const request = async url => new Response(await snapshot(new URL(url).pathname.split('/').at(-1) || 'index.html'));
  assert.equal((await readJpaRelease(request)).sha,app.releaseSha);
  await assert.rejects(readJpaRelease(url=>url.endsWith('.json')?request(url):new Response('stale')),/do not match/);
});
