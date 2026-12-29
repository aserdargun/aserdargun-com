import assert from 'node:assert/strict';import {readFile,stat,readdir} from 'node:fs/promises';import path from 'node:path';import * as data from '../src/content.mjs';import {slugs,siteOrigin} from '../src/pages.mjs';import {diagrams} from '../src/interactive.mjs';
let checks=0;const ok=(v,m)=>{assert(v,m);checks++;};const ids=a=>new Set(a.map(x=>x.id));const comps=ids(data.components),src=ids(data.sources),adr=ids(data.decisions),rels=ids(data.relations);
function localized(x,p='content'){if(!x||typeof x!=='object')return;if('tr'in x||'en'in x){ok(typeof x.tr==='string'&&x.tr.trim().length>0,`${p}: missing TR`);ok(typeof x.en==='string'&&x.en.trim().length>0,`${p}: missing EN`);}else for(const[k,v]of Object.entries(x))localized(v,p+'.'+k);}
localized(data);
for(const name of ['components','sources','decisions','relations','walkthroughs','statusRecords'])ok(ids(data[name]).size===data[name].length,'duplicate IDs in '+name);
for(const c of data.components){ok(src.has(c.source),'component source');ok(adr.has(c.decision),'component ADR');}
for(const r of data.relations){ok(comps.has(r.from)&&comps.has(r.to),'relation endpoint');ok(!(r.from==='supervisor'&&['executor','gateway','computer'].includes(r.to)),'Supervisor control bypass');ok(!(r.from==='decision'&&['executor','gateway','computer'].includes(r.to)),'model policy bypass');ok(!(r.from==='train'&&r.to==='registry'),'automatic promotion');}
for(const w of data.walkthroughs)for(const s of w.steps)ok(comps.has(s.component),'walkthrough reference');
for(const s of data.statusRecords){ok(src.has(s.source),'status evidence source');ok(s.date==='2026-09-19','architecture date drift');ok(s.limitation.tr&&s.limitation.en,'status limitation');}
ok(data.site.repository.url===null&&!data.site.repository.verified,'unverified application repository');
// Published counts and the SHA-256 provenance record must agree with the data they describe.
const numWords={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18,nineteen:19,twenty:20};
const num=s=>/^\d+$/.test(s)?+s:numWords[s.toLowerCase()];
const countClaims=[['architecture',data.components.length,/\b(\d+)\s+bileşen/,/\b(\d+|[a-z]+)\s+AOS target component/i],['docs/decisions',data.decisions.length,/\b(\d+|[a-z]+)\s+mimari karar/i,/\b(\d+|[a-z]+)\s+AOS architecture decision/i],['docs/sources',data.sources.length,/\b(\d+)\s+kaynak belge/,/\b(\d+)\s+source document/]];
for(const [slug,expected,trRe,enRe] of countClaims)for(const [lang,re] of [['tr',trRe],['en',enRe]]){const m=data.pageDescriptions[slug][lang].match(re);ok(m!==null,`${slug}/${lang}: description states no count`);ok(num(m[1])===expected,`${slug}/${lang}: description claims ${m[1]}, data has ${expected}`);}
const provenance=JSON.parse(await readFile('docs/SOURCE_PROVENANCE.json','utf8'));
ok(provenance.documents.length===data.sources.length,'provenance record and published sources differ in count');
for(const [i,s] of data.sources.entries()){const p=provenance.documents[i];ok(p&&p.file===s.file,'provenance record does not match source '+s.file);ok(p&&/^[a-f0-9]{64}$/.test(p.sha256),'provenance sha256 missing for '+s.file);ok(s.date===provenance.packageDate,'source date does not match package date: '+s.file);}
for(const [view,d]of Object.entries(diagrams)){
 const boxes=d.nodes.map(([id,x,y])=>({id,x,y,w:180,h:60}));for(const b of boxes)ok(comps.has(b.id),'diagram component');
 for(const [id,p]of d.edges){ok(rels.has(id),'diagram relation');const r=data.relations.find(r=>r.id===id);let pos=[0,0],start=null,segments=[];for(const match of p.matchAll(/([MHV])([\d.]+)(?:\s+([\d.]+))?/g)){const [_,op,a,b]=match;const next=op==='M'?[+a,+b]:op==='H'?[+a,pos[1]]:[pos[0],+a];if(op==='M')start=next;else segments.push([pos,next]);pos=next;}const touches=(point,box)=>box&&point[0]>=box.x&&point[0]<=box.x+box.w&&point[1]>=box.y&&point[1]<=box.y+box.h;ok(touches(start,boxes.find(b=>b.id===r.from)),`${view}/${id}: wrong start`);ok(touches(pos,boxes.find(b=>b.id===r.to)),`${view}/${id}: wrong end`);
 for(const [a,b]of segments)for(const box of boxes){const crosses=a[0]===b[0]?a[0]>box.x&&a[0]<box.x+box.w&&Math.max(a[1],b[1])>box.y&&Math.min(a[1],b[1])<box.y+box.h:a[1]>box.y&&a[1]<box.y+box.h&&Math.max(a[0],b[0])>box.x&&Math.min(a[0],b[0])<box.x+box.w;ok(!crosses,`${view}/${id}: line crosses ${box.id}`);}
 }
}
const hostConfig=JSON.parse(await readFile('dist/staticwebapp.config.json','utf8'));ok(hostConfig.trailingSlash==='auto','directory redirects must preserve file URLs');
const titles=new Set();let pages=0,links=0;
for(const lang of ['tr','en'])for(const slug of slugs){const route=`/${lang}/${slug?slug+'/':''}`,html=await readFile('dist'+route+'index.html','utf8');pages++;ok(html.includes(`<html lang="${lang}">`),'html lang');ok(!/\/Users\/|127\.0\.0\.1|localhost:|\/Volumes\//.test(html),'private machine details');const title=html.match(/<title>(.*?)<\/title>/)[1];ok(slug===''?title===`${data.site.code} - ${data.site.name}`:!titles.has(title),'title must be the brand name on the entry page and unique elsewhere: '+title);if(slug!=='')titles.add(title);ok(html.includes(`<meta property="og:site_name" content="${data.site.name}">`),'og:site_name');ok(html.includes(`<meta property="og:title" content="${title}">`),'og:title must mirror the title');ok(html.includes('hreflang="tr"')&&html.includes('hreflang="en"'),'alternates');ok(html.includes('name="description"'),'description');ok(html.includes(`rel="canonical" href="${siteOrigin}${route}"`),'canonical origin');ok(!/href="(?:null|undefined|#)"/.test(html),'dummy link');ok(html.includes('<link rel="icon" type="image/svg+xml" href="/favicon.svg">')&&html.includes('<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">')&&html.includes('<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">'),'favicon icon links');
// Every page promises a 1200x630 card in its own metadata and must name the card
// written in its own language; a shared card would send a Turkish page out with an
// English image and vice versa.
const ogImage=html.match(/<meta property="og:image" content="([^"]+)">/);
ok(ogImage&&ogImage[1]===`${siteOrigin}/social-${lang}.png`,'og:image must name this language\'s own card: '+lang+'/'+slug);
ok(html.includes('<meta property="og:image:width" content="1200">')&&html.includes('<meta property="og:image:height" content="630">'),'og:image declares 1200x630: '+lang+'/'+slug);
 for(const match of html.matchAll(/(?:href|src)="([^"]+)"/g)){const href=match[1];if(!href.startsWith('/')&&!href.startsWith('#'))continue;links++;const u=new URL(href,'https://example.test'+route);const f='dist'+u.pathname+(u.pathname.endsWith('/')?'index.html':'');ok((await stat(f)).isFile(),'missing target: '+f);if(u.hash){const target=await readFile(f,'utf8');ok(target.includes(`id="${u.hash.slice(1)}"`),'missing fragment '+href);}}
}
for(const f of ['social-tr.png','social-en.png','sitemap.xml','robots.txt','404.html','release.json'])ok((await stat('dist/'+f)).size>0,'missing asset '+f);
// The sitemap and robots.txt are published SEO surfaces, and this gate used to
// assert only that the files were not empty. A sitemap that listed the wrong
// routes, dropped a page, or still named the previous origin would publish with
// a green build — the exact drift the release record already reports. The
// expectation is measured from the pages that were actually built: every page's
// own canonical URL must appear in the sitemap exactly once, and robots.txt must
// point at that one sitemap.
const sitemapXml=await readFile('dist/sitemap.xml','utf8');const robotsTxt=await readFile('dist/robots.txt','utf8');
const builtFiles=[];const walk=async dir=>{for(const e of await readdir(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())await walk(p);else if(e.name==='index.html')builtFiles.push(p);}};await walk('dist');
const canonicalOf=html=>(html.match(/<link rel="canonical" href="([^"]+)">/)||[])[1];
const expected=new Set();for(const f of builtFiles){const c=canonicalOf(await readFile(f,'utf8'));ok(c,'built page without a canonical: '+f);expected.add(c);}
const locs=[...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
ok(locs.length===new Set(locs).size,'sitemap lists the same route twice');
for(const loc of locs){ok(expected.has(loc),'sitemap lists a route that is not a built page: '+loc);ok(loc.startsWith(siteOrigin+'/'),'sitemap names a URL outside the site origin: '+loc);}
for(const c of expected)ok(locs.includes(c),'built page is missing from the sitemap: '+c);
ok(locs.length===expected.size,'sitemap and built pages differ in count: '+locs.length+' vs '+expected.size);
// Every sitemap entry must offer both locales of its own route, so a search engine
// never lands on a page whose alternate points at a different document.
for(const block of sitemapXml.split('<url>').slice(1)){const loc=(block.match(/<loc>([^<]+)<\/loc>/)||[])[1];const hrefs=[...block.matchAll(/<xhtml:link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map(m=>m[2]);const route=loc.slice(siteOrigin.length);for(const lang of ['tr','en'])ok(hrefs.includes(siteOrigin+route.replace(/^\/(tr|en)\//,'/'+lang+'/')),'sitemap entry misses its '+lang+' alternate: '+loc);}
const sitemapRefs=[...robotsTxt.matchAll(/^Sitemap:\s*(\S+)/gm)].map(m=>m[1]);
ok(sitemapRefs.length===1,'robots.txt must name exactly one sitemap');
ok(sitemapRefs[0]===siteOrigin+'/sitemap.xml','robots.txt must name this origin\'s sitemap: '+sitemapRefs[0]);
// The 404 page is served from one host rewrite for every unknown path, so it must
// carry both locales itself and pick the right one from the requested path. These
// files were previously never opened by this gate, which is how a Turkish-only page
// could be published behind an English URL with a green build.
{const html=await readFile('dist/404.html','utf8');
 for(const lang of ['tr','en'])ok(new RegExp(`<section class="error-page" data-error-lang="${lang}" lang="${lang}"`).test(html),'404 page is missing a lang-tagged '+lang+' block');
 ok(html.includes('<meta name="robots" content="noindex">'),'404 page must be noindex');
 ok(!html.includes('error-translation'),'404 page still carries the removed translation section');
 for(const m of html.matchAll(/(?:href|src)="([^"]+)"/g)){const href=m[1];if(!href.startsWith('/'))continue;const u=new URL(href,'https://example.test/404.html');const f='dist'+u.pathname+(u.pathname.endsWith('/')?'index.html':'');ok((await stat(f)).isFile(),'404 page links to a missing target: '+href);}}
// Favicon: the aserdargun.com family frame — 320 plate, dark ground, accent disc, dark mark, code label — plus raster fallbacks.
const favicon=await readFile('dist/favicon.svg','utf8');
ok(favicon.includes('viewBox="0 0 320 320"'),'favicon plate');
ok(/<rect[^>]*width="320"[^>]*height="320"[^>]*rx="64"[^>]*fill="#121310"/.test(favicon),'favicon ground');
ok(/<circle[^>]*cx="160"[^>]*cy="142"[^>]*r="108"[^>]*fill="#c5f36b"/.test(favicon),'favicon disc');
ok(favicon.includes('stroke="#0c0d0a"')&&favicon.includes('>AOS</text>'),'favicon mark and label');
ok(favicon.includes('aria-label="AOS — Agent Operating System"'),'favicon accessible name');
const pngSig=Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]);
for(const[f,size]of[['favicon-32.png',32],['apple-touch-icon.png',180]]){const b=await readFile('dist/'+f);ok(b.subarray(0,8).equals(pngSig),'favicon raster is not a PNG: '+f);ok(b.readUInt32BE(16)===size&&b.readUInt32BE(20)===size,'favicon raster dimensions: '+f);}
// The declared size is a claim about the file, so measure the file. Nothing else in
// this gate opened the social cards, which is how a re-exported or half-generated
// card could publish a size its own metadata does not describe.
for(const f of['social-tr.png','social-en.png']){const b=await readFile('dist/'+f);ok(b.subarray(0,8).equals(pngSig),'social card is not a PNG: '+f);ok(b.readUInt32BE(16)===1200&&b.readUInt32BE(20)===630,'social card must really be 1200x630: '+f);}
for(const f of ['content.js','interactive.js','client.js']){const text=await readFile('dist/'+f,'utf8');ok(!/\/Users\/|\/Volumes\//.test(text),'private path in JS');}

const release=JSON.parse(await readFile('dist/release.json','utf8'));ok(release.origin===siteOrigin,'release origin');ok(release.repository==='aserdargun/aserdargun-com'&&release.directory==='apps/aos','site source');if(process.env.CI)ok(/^[a-f0-9]{40}$/.test(release.commit),'CI release commit identity');

console.log(`PASS: ${checks} content, reference, geometry, metadata and static asset assertions; ${pages} localized pages; ${links} internal links/assets. Site checks only.`);
