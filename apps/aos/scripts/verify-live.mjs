import assert from 'node:assert/strict';
const [base,expectedCommit]=process.argv.slice(2);
const origin=base?.replace(/\/$/,'');
assert(origin&&expectedCommit,'Usage: node scripts/verify-live.mjs https://aserdargun.com/aos/ <commit>');
const url=new URL(origin);assert(url.protocol==='https:','HTTPS required');
let release;
for(let attempt=0;attempt<12;attempt++){
 try{const r=await fetch(`${origin}/release.json?v=${expectedCommit}`,{signal:AbortSignal.timeout(15000)});assert.equal(r.status,200);assert.match(r.headers.get('content-type'),/application\/json/);release=await r.json();if(release.commit===expectedCommit)break;}catch(error){if(attempt===11)throw error;}
 await new Promise(r=>setTimeout(r,5000));
}
assert.equal(release?.commit,expectedCommit,'Live commit mismatch');assert.equal(release.origin,'https://aserdargun.com/aos');
assert.equal(release.repository,'aserdargun/aserdargun-com');
assert.equal(release.directory,'apps/aos');assert.equal(release.architectureRecord,'2026-09-19');
const cases=[['/tr/','text/html','Planla.'],['/en/','text/html','Execute.'],['/tr/architecture/','text/html','Safety Policy'],['/en/walkthrough/','text/html','Task flow'],['/en/docs/models/','text/html','Bonsai-2'],['/styles.css','text/css',':root'],['/client.js','javascript','renderDiagram'],['/content.js','javascript','components'],['/interactive.js','javascript','diagramHTML'],['/sitemap.xml','xml',release.origin],['/robots.txt','text/plain',release.origin]];
async function verifyAssets(){
for(const [path,type,content]of cases){const r=await fetch(origin+path,{redirect:'manual',signal:AbortSignal.timeout(15000)});assert.equal(r.status,200,path+' must be served directly; location='+r.headers.get('location'));assert(r.headers.get('content-type')?.includes(type),path+' MIME');assert((await r.text()).includes(content),path+' content');}
for(const lang of ['tr','en']){const r=await fetch(`${origin}/social-${lang}.png`);assert.equal(r.status,200);assert.match(r.headers.get('content-type'),/image\/png/);assert.equal(Buffer.from(await r.arrayBuffer()).subarray(0,8).toString('hex'),'89504e470d0a1a0a');}
// The shared host serves its own HTTP 404. Check the bilingual AOS error
// document independently of the host-wide fallback.
const missing=await fetch(origin+'/en/aos-release-404-check/');assert.equal(missing.status,404);
const errorPage=await fetch(origin+'/404.html');
assert.equal(errorPage.status,200);
const missingHtml=await errorPage.text();
for(const[l,heading]of[['tr','Bu yol burada bitiyor.'],['en','This path ends here.']]){assert(missingHtml.includes(`data-error-lang="${l}"`),'404 page is missing the '+l+' block');assert(missingHtml.includes(heading),'404 page is missing the '+l+' message');assert(missingHtml.includes(`href="/aos/${l}/"`),'404 page is missing the '+l+' return link');}
assert(missingHtml.includes('<meta name="robots" content="noindex">'),'404 page must be noindex');
// The sitemap is a published SEO surface. A sitemap left over from the previous
// origin was a real failure on this site, so the live file is measured instead of
// trusted: every route it names must sit under this origin, and robots.txt must
// point at exactly that one file.
const robotsText=await (await fetch(origin+'/robots.txt',{signal:AbortSignal.timeout(15000)})).text();
const sitemapRefs=[...robotsText.matchAll(/^Sitemap:\s*(\S+)/gm)].map(m=>m[1]);
assert.equal(sitemapRefs.length,1,'robots.txt must name exactly one sitemap');
assert.equal(sitemapRefs[0],release.origin+'/sitemap.xml','robots.txt must name this origin\'s sitemap');
const sitemapText=await (await fetch(origin+'/sitemap.xml',{signal:AbortSignal.timeout(15000)})).text();
const sitemapLocs=[...sitemapText.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
assert(sitemapLocs.length>0,'sitemap must list routes');
for(const loc of sitemapLocs)assert(loc.startsWith(release.origin+'/'),'sitemap names a URL outside this origin: '+loc);
}
// A release manifest can reach an edge before its previously cached assets expire.
for(let attempt=0;attempt<12;attempt++){try{await verifyAssets();break;}catch(error){if(attempt===11)throw error;await new Promise(resolve=>setTimeout(resolve,5000));}}
console.log(JSON.stringify({result:'PASS',origin,commit:release.commit,builtAt:release.builtAt,checks:'Release identity, TR/EN routes, content types, CSS/JS, sitemap, robots, social PNGs, HTTP 404 and bilingual error document',scope:'Static website only'},null,2));
