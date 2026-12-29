// Build each project in its own directory. Only its public export may enter a shard.
import { existsSync, mkdirSync, cpSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../',import.meta.url));
const staging = path.join(root,'.portfolio-build');
const output = path.join(root,'.site-dist');
const all = 'adp agr aia ant aos arl bee cld cpu ctx cul cvl dcl dpl dtr eng evl gex gpu hex hns ilm itl lcl llm mem pdt pol prh rsi rtx sec swi tfl usl vis wfm wml'.split(' ');
const next = ['aia','bee','itl','swi','usl'];
const singlePage = ['ctx','evl','hns','lcl','llm','sec'];
const rootAssets = new Set(['assets','images','textures','fonts','licenses','art','models','examples','renders','sim','physical','programs','source','evidence','schemas','data','_next']);
const files = dir => readdirSync(dir,{recursive:true,withFileTypes:true}).filter(entry=>{
  if (entry.isSymbolicLink()) throw new Error('Symbolic link in static export: '+entry.name);
  return entry.isFile();
}).map(f=>path.relative(dir,path.join(f.parentPath,f.name)).split(path.sep).join('/')).sort();
const json = p=>JSON.parse(readFileSync(p,'utf8'));
function write(file,body) { mkdirSync(path.dirname(file),{recursive:true}); writeFileSync(file,body); }
const git = (...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8'}).trim();
const sha256 = b=>createHash('sha256').update(b).digest('hex');
const revision = c=>git('log','-1','--format=%H','--','apps/'+c);
function build(c,install) {
  const cwd=path.join(root,'apps',c);
  const env={...process.env,CI:'true',PORTFOLIO_BUILD:'1',NEXT_TELEMETRY_DISABLED:'1',NEXT_PUBLIC_COMMIT_SHA:revision(c)};
  if(['hns','sec','llm','gex','wfm'].includes(c))env.VITE_PORTFOLIO_BASE='/'+c+'/';
  if(next.includes(c)) env.NEXT_PUBLIC_PORTFOLIO_BASE='/'+c;
  if(c==='aos') env.SITE_ORIGIN='https://aserdargun.com/aos';
  const run=(cmd,...args)=>execFileSync(cmd,args,{cwd,env,stdio:'inherit'});
  if(install)run('npm','ci','--no-audit','--no-fund',...(['agr','adp','gex','wml'].includes(c)?['--legacy-peer-deps']:[]));
  if(['prh','rsi'].includes(c))run('npm','test');
  if(c==='pol') {
    run('node','tools/verify.mjs','--portable','--no-write');
    rmSync(path.join(cwd,'dist'),{recursive:true,force:true});
    for(const file of 'index.html app.js favicon.svg icon.png apple-icon.png assets data programming-languages.md cs-coverage-assessment.md staticwebapp.config.json'.split(' ')){
      cpSync(path.join(cwd,file),path.join(cwd,'dist',file),{recursive:true});
    }
  } else {
    run('npm','run',['gpu','usl','gex'].includes(c)?'build:azure':'build');
  }
}
const portable = /\.(?:js|mjs|css|html|svg|txt|xml|webmanifest)$/;
const oldDomain = new RegExp('https://('+all.join('|')+')\\.aserdargun\\.com(?=[/?#\x22\x27\x60\\\\\\s<)]|$)','g');
function moveLinks(text) {
  return text.replace(oldDomain,(match,c,index,body)=> 'https://aserdargun.com'+(c==='gex' && body.startsWith('/gex/', index+match.length)?'':'/'+c));
}
function relocate(c,source,dest) {
  const rel=files(source).filter(f=>!f.split('/').some(s=>s.startsWith('.')) && !['staticwebapp.config.json','_headers','_redirects','portfolio-deployment.json'].includes(f));
  if(!rel.includes('index.html')) throw Error(c+' missing entry point');
  const conf=[source,path.join(root,'apps',c)].map(d=>path.join(d,'staticwebapp.config.json')).find(existsSync);
  const config=conf?json(conf):{};
  const prefix='/'+c;
  const assetNames=readdirSync(source,{withFileTypes:true}).filter(e=>(rootAssets.has(e.name) && !(c==="aia" && e.name==="models"))||e.isFile() && e.name.includes('.') && !e.name.startsWith('.')).map(e=>e.name.replaceAll('.', '\\.'));
  const asset=new RegExp('([\\x22\\x27\\x60(])/(?=(?:'+assetNames.join('|')+')(?:/|[\\x22\\x27\\x60?#)]|$))','g');
  const policy=config.globalHeaders?.['Content-Security-Policy'];
  let size=0;
  const digest=createHash('sha256');
  // DTR lists hashes of the files shipped to browsers. Its standalone build
  // precedes URL rebasing, so finalize its manifest after the covered assets.
  const hashes = new Map();
  const order = c==='dtr' ? [...rel.filter(f=>f!=='release.json'),'release.json'] : rel;
  for(const f of order){
    if(/(^|\/)(?:node_modules|package(?:-lock)?\.json|[^/]+\.map|[^/]+\.env|private-applications\.json)(\/|$)/i.test(f))throw Error('Non-public file '+c+'/'+f);
    const file=path.join(source,f);
    let bytes=readFileSync(file);
    if(portable.test(f)){
      let s=moveLinks(bytes.toString());
      // These builds already emit final URLs, including dynamically composed asset paths.
      if(!['gex','prh','rsi'].includes(c)){
        // Only prefix known local resources. Preserve URLs, protocol-relative links,
        // API endpoints, client-side route patterns and in-memory JSON pointers.
        s=s.replace(asset,'$1'+prefix+'/');
        if(f.endsWith('.html'))s=s.replace(/\b(href|src|action|poster)="\/(?!\/)([^"]*)"/gi,(match,k,v)=>{
          if(v===c || v.startsWith(c+'/') || v.startsWith('api/'))return match;
          return k+'="'+prefix+'/'+v+'"';
        });
        // Vite stores preloads as relative entries and prefixes a slash at runtime.
        if(c==='gpu' && f.endsWith('.js') && s.includes('__vite__mapDeps'))s=s.replaceAll('"_next/static/chunks/','"gpu/_next/static/chunks/');
        if(c==='aos' && f.endsWith('.js'))s=s.replaceAll('"/tr/', '"/aos/tr/').replaceAll('"/en/', '"/aos/en/');
      }
      bytes=Buffer.from(s);
    }
    if(f.endsWith('.html') && policy?.includes("'sha256-")){
      // Inline hashes are computed on final HTML, after URL rebasing.
      const html=bytes.toString();
      for(const [,attrs,js] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){
        if(!js.trim() || /\bsrc=/.test(attrs)) continue;
        const h="'sha256-"+createHash('sha256').update(js).digest('base64')+"'";
        config.extraHashes=[...new Set([...(config.extraHashes??[]),h])];
      }
    }
    if(c==='dtr' && f==='release.json') {
      const manifest=JSON.parse(bytes);
      for(const name of Object.keys(manifest.assets)){
        if(!hashes.has(name))throw Error('DTR release references missing file '+name);
        manifest.assets[name]=hashes.get(name);
      }
      bytes=Buffer.from(JSON.stringify(manifest,null,2)+'\n');
    }
    if(['prh','rsi'].includes(c) && !bytes.equals(readFileSync(file)))
      throw Error('Changed path-native lab asset: '+c+'/'+f);
    size+=bytes.length;
    hashes.set(f,sha256(bytes));
    write(path.join(dest,f),bytes);
  }
  if(c==='aos' || c==='dtr'){
    const release=json(path.join(dest,'release.json'));
    if(release.repository!=='aserdargun/aserdargun-com' || release.directory!=='apps/'+c)
      throw Error('Unexpected release source for '+c);
    if(c==='aos' && release.origin!=='https://aserdargun.com/aos')throw Error('Wrong AOS address');
    if(c==='dtr' && release.assets['index.html']!==hashes.get('index.html'))throw Error('Wrong DTR entry digest');
  }
  for(const f of rel)digest.update(f+'\0'+hashes.get(f)+'\n');
  const record={code:c,repository:'aserdargun/aserdargun-com',sha:revision(c),path:prefix+'/',files:rel.length,bytes:size,sha256:digest.digest('hex'),indexSha256:sha256(readFileSync(path.join(dest,'index.html')))};
  write(path.join(dest,'portfolio-deployment.json'),JSON.stringify(record)+'\n');
  const headers=config.globalHeaders??{};
  if(config.extraHashes) headers['Content-Security-Policy']=policy.replace(/'sha256-[^']+' */g,'').replace('script-src ', 'script-src '+config.extraHashes.join(' ')+' ');
  write(path.join(staging,'settings',c+'.json'),JSON.stringify({headers,mimeTypes:config.mimeTypes??{}}));
  console.log(c,rel.length,size);
}
function stage(c){
  if(!all.includes(c))throw Error('Unknown project '+c);
  const exp=next.includes(c)||c==='gpu'?'out':c==='gex'?'azure-artifact/gex':'dist';
  const source=path.join(root,'apps',c,exp);
  const dest=path.join(staging,'apps',c);
  rmSync(dest,{recursive:true,force:true});
  relocate(c,source,dest);
}
function compose(){
  const config=json(path.join(root,'staticwebapp.config.json'));
  const records=[];
  const portalSHA=git('rev-parse','HEAD');
  for(const c of all){
    const src=path.join(staging,'apps',c), dest=path.join(output,c);
    const marker=json(path.join(src,'portfolio-deployment.json'));
    if(marker.sha!==revision(c)||marker.code!==c)throw Error('Wrong source revision for '+c);
    const digest=createHash('sha256');
    for(const f of files(src).filter(k=>k!=='portfolio-deployment.json'))digest.update(f+'\0'+sha256(readFileSync(path.join(src,f)))+'\n');
    if(marker.sha256!==digest.digest('hex'))throw Error('Broken artifact '+c);
    rmSync(dest,{force:true,recursive:true});
    cpSync(src,dest,{recursive:true});
    const cfg=json(path.join(staging,'settings',c+'.json'));
    const headers={};
    for(const [k,v] of Object.entries(cfg.headers)){
      if(v===config.globalHeaders[k])continue;
      headers[k] = k==='Content-Security-Policy' ? v.replaceAll('; ', ';') : v;
    }
    for(const [ext,type] of Object.entries(cfg.mimeTypes))if(!config.mimeTypes[ext])config.mimeTypes[ext]=type.split(';')[0];
    const base='/'+c;
    // SPA language paths are reserved per app. Asset and API requests keep real 404s.
    if(singlePage.includes(c))for(const locale of ['tr','en']){
      config.routes.push({route:base+'/'+locale+'*',rewrite:base+'/index.html',headers});
    }
    if(c==='ctx'||c==='evl')config.routes.push({route:base+'/',redirect:base+(c==='ctx'?'/en/pipeline':'/en/'),statusCode:302});
    if(Object.keys(headers).length)config.routes.push({route:base+'/*',headers});
    records.push(marker);
  }
  config.platform={apiRuntime:'node:22'};
  config.mimeTypes['.blend']='application/octet-stream';
  write(path.join(output,'staticwebapp.config.json'),JSON.stringify(config));
  write(path.join(output,'portfolio-release.json'),JSON.stringify({repository:'aserdargun/aserdargun-com',commit:portalSHA,runId:process.env.GITHUB_RUN_ID??'local',apps:records},null,2)+'\n');
  const exported=files(output);
  const total=exported.reduce((sum,f)=>sum+readFileSync(path.join(output,f)).length,0);
  const configBytes=Buffer.byteLength(JSON.stringify(config));
  console.log({files:exported.length,total,configBytes,apps:records.length});
  if(total>=250000000 || exported.length>15000 || configBytes>20000)throw Error('Static site exceeds deployment budget');
}
const [action,...args]=process.argv.slice(2);
if(action==='compose') compose();
else if(['build','stage'].includes(action)){
  for (const c of args.length?args:all) {
    if(!all.includes(c)) throw Error('Unknown app '+c);
    if(action==='build')build(c,true);
    stage(c);
  }
}else throw Error('Expected build, stage, or compose');
