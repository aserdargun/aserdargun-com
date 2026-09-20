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
const missing=await fetch(origin+'/en/aos-release-404-check/');assert.equal(missing.status,404);assert((await missing.text()).includes('This path ends here.'));
}
// A release manifest can reach an edge before its previously cached assets expire.
for(let attempt=0;attempt<12;attempt++){try{await verifyAssets();break;}catch(error){if(attempt===11)throw error;await new Promise(resolve=>setTimeout(resolve,5000));}}
console.log(JSON.stringify({result:'PASS',origin,commit:release.commit,builtAt:release.builtAt,checks:'Release identity, TR/EN routes, content types, CSS/JS, sitemap, robots, social PNGs, bilingual HTTP 404',scope:'Static website only'},null,2));
