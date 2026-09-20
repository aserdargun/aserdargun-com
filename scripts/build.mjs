import {mkdir,rm,copyFile,writeFile,readdir,readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import sharp from 'sharp';
import {page,slugs,siteOrigin} from '../src/pages.mjs';
import {site} from '../src/content.mjs';
const root=fileURLToPath(new URL('..',import.meta.url)),out=path.join(root,'dist');
await rm(out,{recursive:true,force:true});await mkdir(out,{recursive:true});
for(const f of await readdir(path.join(root,'public')))await copyFile(path.join(root,'public',f),path.join(out,f));
// Azure trailingSlash routing recognizes .js assets; emit browser modules with that extension.
for(const name of ['content','interactive','client']){const source=await readFile(path.join(root,'src',name+'.mjs'),'utf8');await writeFile(path.join(out,name+'.js'),source.replaceAll(".mjs'",".js'"));}
for(const lang of ['tr','en']){
 for(const slug of slugs){const dir=path.join(out,lang,slug);await mkdir(dir,{recursive:true});await writeFile(path.join(dir,'index.html'),page(lang,slug));}
 await writeFile(path.join(out,lang,'404.html'),page(lang,'',true));
 const words=lang==='tr'?['Planla.','Uygula.','Doğrula.']:['Plan.','Execute.','Verify.'];
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#111310"/><text x="65" y="75" fill="#f2f3ed" font-family="Arial" font-size="30" font-weight="700">AOS</text><text x="165" y="75" fill="#a6afa0" font-family="Arial" font-size="20">Agent Operating System</text><path d="M65 106 H1135" stroke="#363b32"/>${words.map((w,i)=>`<text x="65" y="${235+i*112}" fill="${i===2?'#c5f36b':'#f2f3ed'}" font-family="Arial" font-size="105" font-weight="500" letter-spacing="-5">${w}</text>`).join('')}<rect x="750" y="166" width="320" height="324" fill="none" stroke="#505949" stroke-dasharray="6 6"/>${['PLAN','POLICY','ISOLATED COMPUTER','VERIFY'].map((w,i)=>`<rect x="785" y="${190+i*74}" width="250" height="45" fill="#171e13" stroke="${i===2?'#8bd9e4':'#546744'}"/><text x="910" y="${218+i*74}" fill="#e7eddf" font-size="15" font-family="Arial" text-anchor="middle">${w}</text>${i<3?`<path d="M910 ${235+i*74} v29 m-4 -5 l4 5 l4 -5" stroke="#c5f36b" fill="none"/>`:''}`).join('')}<text x="65" y="573" fill="#a6afa0" font-family="Arial" font-size="18">${lang==='tr'?'Yerel modeller. Açık durum. İnsan kontrolü.':'Local models. Explicit state. Human control.'}</text><text x="750" y="550" fill="#a6afa0" font-family="Arial" font-size="14">${lang==='tr'?'Hedef mimari · Ürün anlatımı':'Target architecture · Product explanation'}</text></svg>`;
 await sharp(Buffer.from(svg)).png().toFile(path.join(out,`social-${lang}.png`));
}
await writeFile(path.join(out,'index.html'),page('tr',''));
await writeFile(path.join(out,'404.html'),page('tr','',true).replace('</main>', '<section class="error-translation" lang="en"><h2>This path ends here.</h2><p>The page you requested could not be found.</p><a class="button" href="/en/">Return to overview →</a></section></main>'));
await writeFile(path.join(out,'robots.txt'),`User-agent: *\nAllow: /\nSitemap: ${siteOrigin}/sitemap.xml\n`);
await writeFile(path.join(out,'sitemap.xml'),`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${slugs.flatMap(slug=>['tr','en'].map(lang=>`<url><loc>${siteOrigin}/${lang}/${slug?slug+'/':''}</loc>${['tr','en'].map(l=>`<xhtml:link rel="alternate" hreflang="${l}" href="${siteOrigin}/${l}/${slug?slug+'/':''}"/>`).join('')}</url>`)).join('')}</urlset>`);
console.log(`Built ${slugs.length*2} localized pages, entry page, 404 pages, sitemap and 2 social images. Static site only.`);

let commit=process.env.GITHUB_SHA;
if(!commit){try{commit=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim();}catch{commit='local-uncommitted';}}
await writeFile(path.join(out,'release.json'),JSON.stringify({site:'aos-public-site',version:'1.0.0',commit,builtAt:new Date().toISOString(),origin:siteOrigin,architectureRecord:'2026-09-19',scope:'Public website only; not an AOS runtime release.'},null,2)+'\n');
