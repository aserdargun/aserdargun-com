import {components,walkthroughs} from './content.mjs';
import {diagramHTML,inspectorHTML,diagrams,esc} from './interactive.mjs';
const lang=document.documentElement.lang;
const base=location.pathname.startsWith('/aos/')?'/aos':'';
const t=o=>o[lang];
const tx=(tr,en)=>lang==='tr'?tr:en;
const params=new URLSearchParams(location.search);
let view=Object.hasOwn(diagrams,params.get('view'))?params.get('view'):'system';
let selected=components.some(c=>c.id===params.get('node'))?params.get('node'):'operator';
let scenario=walkthroughs.some(w=>w.id===params.get('flow'))?params.get('flow'):'simple';
let step=Math.max(0,Math.min(Math.trunc(Number(params.get('step')))||0,walkthroughs.find(w=>w.id===scenario).steps.length-1));
let choice=['approve','reject','takeover'].includes(params.get('choice'))?params.get('choice'):null;
if(scenario==='human'&&!choice&&step>1)step=1;
if(scenario==='human'&&['reject','takeover'].includes(choice)&&step>2)step=2;
let playing=false,timer=null;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
function sync(){
 const q=new URLSearchParams(); q.set('view',view);q.set('node',selected);q.set('flow',scenario);q.set('step',step);if(choice)q.set('choice',choice);
 document.querySelectorAll('[data-language]').forEach(a=>{const u=new URL(a.href);u.search=q.toString();a.href=u.pathname+u.search;});
 // Keep explanatory UI state in the address, never in a remote service.
 history.replaceState(null,'',location.pathname+'?'+q+location.hash);
}
function renderDiagram(){
 if(!document.querySelector('#diagram'))return;
 if(!diagrams[view].nodes.some(([id])=>id===selected))selected=diagrams[view].nodes[0][0];
 document.querySelector('#diagram').innerHTML=diagramHTML(lang,view,selected);
 document.querySelector('#inspector').innerHTML=inspectorHTML(lang,selected,base);
 document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.view===view));
}
function current(){return walkthroughs.find(w=>w.id===scenario);}
function gate(){return current().steps[step]?.gate&&!choice;}
function terminal(){return step===current().steps.length-1||(scenario==='human'&&step>=2&&['reject','takeover'].includes(choice));}
function pause(){playing=false;clearTimeout(timer);timer=null;}
function renderWalk(){
 const content=document.querySelector('#step-content');if(!content)return;
 const w=current(),s=w.steps[step];
 document.querySelectorAll('[data-scenario]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.scenario===scenario));
 document.querySelector('#step-list').innerHTML=w.steps.map((s,i)=>`<li class="${i===step?'active':i<step?'done':''}"><span>${i<step?'✓':String(i+1).padStart(2,'0')}</span><div>${esc(t(s.title))}</div></li>`).join('');
 let body=t(s.body),evidence=t(s.evidence),title=t(s.title);
 if(scenario==='human'&&step>=2&&choice==='reject'){title=tx('Eylem reddedildi','Action rejected');body=tx('Akış sonlandırıldı. Executor’a komut gönderilmez; ret ve kapsam kaydı korunur.','The flow has ended. No command is sent to Executor; the rejection and scope record are retained.');evidence=tx('Örnek sonuç: reddedildi; başarı iddiası yok.','Example result: rejected; no success claim.');}
 if(scenario==='human'&&step>=2&&choice==='takeover'){title=tx('Kontrol kullanıcıda','The user has control');body=tx('Ajan girdileri ve bekleyen eylemler iptal edilir. Tek girdi sahibi insandır. Ajanın devamı yeni gözlem ve yeni sahiplik gerektirir; bu örnek burada sona erer.','Agent inputs and pending actions are cancelled. The human is the sole input owner. Resuming requires a fresh observation and a new lease; this example ends here.');evidence=tx('Örnek sahiplik: HUMAN; ajan eylemi yok.','Example ownership: HUMAN; no agent action.');}
 content.innerHTML=`<div class="step-counter">${tx('ADIM','STEP')} ${String(step+1).padStart(2,'0')} / ${String(w.steps.length).padStart(2,'0')} <span>${esc(t(components.find(c=>c.id===s.component).name))}</span></div><h3>${esc(title)}</h3><p>${esc(body)}</p><div class="evidence"><span>${tx('ÖRNEK KANIT','EXAMPLE EVIDENCE')}</span><p>${esc(evidence)}</p></div>${gate()?`<div class="human-choices" role="group" aria-label="${tx('Örnek insan kararı','Example human decision')}"><button class="button primary" data-choice="approve">${tx('Onayla','Approve')}</button><button class="button" data-choice="reject">${tx('Reddet','Reject')}</button><button class="button" data-choice="takeover">${tx('Kontrolü al','Take control')}</button></div>`:''}`;
 document.querySelector('[data-action="next"]').disabled=gate()||terminal()||playing;
 document.querySelector('[data-action="play"]').disabled=gate()||terminal()||playing;
 document.querySelector('[data-action="pause"]').disabled=!playing;
 document.querySelector('#play-status').textContent=gate()?tx('İnsan kararı bekleniyor. Oynatma durdu.','Awaiting a human decision. Playback stopped.'):terminal()?tx('Örnek akış tamamlandı. Baştan başlatabilirsiniz.','Example flow ended. You can reset it.'):playing?tx('Oynatılıyor · her 2 saniyede bir adım','Playing · one step every 2 seconds'):tx('Duraklatıldı · istediğiniz hızda ilerleyin','Paused · proceed at your own pace');
}
function next(){if(gate()||terminal()){pause();return;}step++;if(gate()||terminal())pause();renderWalk();sync();}
function schedule(){if(playing)timer=setTimeout(()=>{next();schedule();},2000);}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.dataset.view){view=b.dataset.view;renderDiagram();sync();}
 if(b.dataset.node){selected=b.dataset.node;document.querySelectorAll('[data-node]').forEach(n=>{n.classList.toggle('selected',n.dataset.node===selected);n.setAttribute('aria-pressed',n.dataset.node===selected);});document.querySelector('#inspector').innerHTML=inspectorHTML(lang,selected,base);if(matchMedia('(max-width:600px)').matches){document.querySelector('#inspector').focus({preventScroll:true});document.querySelector('#inspector').scrollIntoView({behavior:'instant',block:'start'});}sync();}
 if(b.dataset.scenario){pause();scenario=b.dataset.scenario;step=0;choice=null;renderWalk();sync();}
 if(b.dataset.choice){choice=b.dataset.choice;step++;pause();renderWalk();sync();document.querySelector('#step-content').setAttribute('tabindex','-1');document.querySelector('#step-content').focus({preventScroll:true});}
 if(b.dataset.action){const a=b.dataset.action;if(a==='next')next();if(a==='play'&&!gate()&&!terminal()){playing=true;renderWalk();schedule();}if(a==='pause'){pause();renderWalk();}if(a==='reset'){pause();step=0;choice=null;renderWalk();sync();}}
 if(b.id==='menu-toggle'){const open=b.getAttribute('aria-expanded')!=='true';b.setAttribute('aria-expanded',open);document.querySelector('#primary-nav').classList.toggle('open',open);}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){const b=document.querySelector('#menu-toggle');b.setAttribute('aria-expanded','false');document.querySelector('#primary-nav').classList.remove('open');}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();renderWalk();}});
reduced.addEventListener('change',()=>{pause();renderWalk();});
renderDiagram();renderWalk();
// The 404 page is one document served for every unknown path, so the only signal
// for which locale to show is the path that was requested. Without this an
// English URL renders Turkish and the reader is told the page is missing in a
// language they did not choose.
if(document.querySelector('[data-error-lang]')){
 const wanted=/^\/(aos\/)?en\//.test(location.pathname)?'en':'tr';
 for(const block of document.querySelectorAll('[data-error-lang]'))block.hidden=block.dataset.errorLang!==wanted;
 document.documentElement.lang=wanted;
 const title=wanted==='en'?'AOS - Page not found':'AOS - Sayfa bulunamadı';document.title=title;
 for(const a of document.querySelectorAll('[data-language]'))a.setAttribute('aria-current',a.dataset.language===wanted?'true':'false');
}
if(document.querySelector('.explorer,.walkthrough'))sync();
