import assert from 'node:assert/strict';
const [origin,expectedCommit]=process.argv.slice(2);
assert(origin&&expectedCommit,'Usage: node scripts/verify-live.mjs https://host <commit>');
const url=new URL(origin);assert(url.protocol==='https:','HTTPS required');
let release;
for(let attempt=0;attempt<12;attempt++){
 try{const r=await fetch(`${origin}/release.json?v=${expectedCommit}`,{signal:AbortSignal.timeout(15000)});assert.equal(r.status,200);assert.match(r.headers.get('content-type'),/application\/json/);release=await r.json();if(release.commit===expectedCommit)break;}catch(error){if(attempt===11)throw error;}
 await new Promise(r=>setTimeout(r,5000));
}
assert.equal(release?.commit,expectedCommit,'Live commit mismatch');assert.equal(release.origin,origin);assert.equal(release.architectureRecord,'2026-09-19');
const cases=[['/tr/','text/html','Planla.'],['/en/','text/html','Execute.'],['/tr/architecture/','text/html','Safety Policy'],['/en/walkthrough/','text/html','Task flow'],['/en/docs/models/','text/html','Bonsai-2'],['/styles.css','text/css',':root'],['/client.js','javascript','renderDiagram'],['/content.js','javascript','components'],['/interactive.js','javascript','diagramHTML'],['/sitemap.xml','xml',origin],['/robots.txt','text/plain',origin]];
async function verifyAssets(){
for(const [path,type,content]of cases){const r=await fetch(origin+path,{redirect:'manual',signal:AbortSignal.timeout(15000)});assert.equal(r.status,200,path+' must be served directly; location='+r.headers.get('location'));assert(r.headers.get('content-type')?.includes(type),path+' MIME');assert((await r.text()).includes(content),path+' content');}
for(const lang of ['tr','en']){const r=await fetch(`${origin}/social-${lang}.png`);assert.equal(r.status,200);assert.match(r.headers.get('content-type'),/image\/png/);assert.equal(Buffer.from(await r.arrayBuffer()).subarray(0,8).toString('hex'),'89504e470d0a1a0a');}
// One 404 document serves every unknown path, so the served document must carry
// both locales and let the page pick by path. Fetched as text we cannot run that
// script, so assert the contract the markup has to keep: both blocks present and
// correctly tagged, with each locale's own return link.
const missing=await fetch(origin+'/en/aos-release-404-check/');assert.equal(missing.status,404);
const missingHtml=await missing.text();
for(const[l,heading]of[['tr','Bu yol burada bitiyor.'],['en','This path ends here.']]){assert(missingHtml.includes(`data-error-lang="${l}"`),'404 page is missing the '+l+' block');assert(missingHtml.includes(heading),'404 page is missing the '+l+' message');assert(missingHtml.includes(`href="/${l}/"`),'404 page is missing the '+l+' return link');}
assert(missingHtml.includes('<meta name="robots" content="noindex">'),'404 page must be noindex');
// The sitemap is a published SEO surface. A sitemap left over from the previous
// origin was a real failure on this site, so the live file is measured instead of
// trusted: every route it names must sit under this origin, and robots.txt must
// point at exactly that one file.
const robotsText=await (await fetch(origin+'/robots.txt',{signal:AbortSignal.timeout(15000)})).text();
const sitemapRefs=[...robotsText.matchAll(/^Sitemap:\s*(\S+)/gm)].map(m=>m[1]);
assert.equal(sitemapRefs.length,1,'robots.txt must name exactly one sitemap');
assert.equal(sitemapRefs[0],origin+'/sitemap.xml','robots.txt must name this origin\'s sitemap');
const sitemapText=await (await fetch(origin+'/sitemap.xml',{signal:AbortSignal.timeout(15000)})).text();
const sitemapLocs=[...sitemapText.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
assert(sitemapLocs.length>0,'sitemap must list routes');
for(const loc of sitemapLocs)assert(loc.startsWith(origin+'/'),'sitemap names a URL outside this origin: '+loc);
}
// A release manifest can reach an edge before its previously cached assets expire.
for(let attempt=0;attempt<12;attempt++){try{await verifyAssets();break;}catch(error){if(attempt===11)throw error;await new Promise(resolve=>setTimeout(resolve,5000));}}
console.log(JSON.stringify({result:'PASS',origin,commit:release.commit,builtAt:release.builtAt,checks:'Release identity, TR/EN routes, content types, CSS/JS, sitemap, robots, social PNGs, bilingual HTTP 404',scope:'Static website only'},null,2));
