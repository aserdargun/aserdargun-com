import {chromium} from '../../apps/cld/node_modules/playwright/index.mjs'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {setTimeout as delay} from 'node:timers/promises'
import {readApplicationRelease,readPortfolio} from '../portal-release.mjs'
import {site} from '../portfolio/config.mjs'

const folder = process.env.WEEKLY_REPORT
const read = path => JSON.parse(readFileSync(path,'utf8'))
const online = async path => {
  const res = await fetch(site+path,{cache:'no-store',redirect:'error',signal:AbortSignal.timeout(22000)})
  assert.equal(res.status,200,path)
  return res.json()
}
const codes = ['cld','lcl','aia']
const expected = execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()
const results = {expected,checks:[]}
const offers = read('apps/cld/src/data/offers.json')
const ref = read('apps/cld/src/data/reference-rate.json')
const price = id => offers.find(r=>r.id===id).prices[0].price
const prices = {
  az:price('azure-blob-hot-lrs-westeurope'), eu:price('azure-front-door-standard-zone6'),
  db:price('aws-lightsail-database-standard-frankfurt'), obj:price('aws-lightsail-object-100gb-frankfurt'),
  pro:price('aws-cloudfront-pro-global'), gcp:price('gcp-storage-standard-belgium'), cdn:price('gcp-cloud-cdn-europe')
}
const {az,eu,db,obj,pro,gcp,cdn}=prices
// A second computation of the six default scenarios, without importing the app estimator.
const scenarios=[
  ['small-web-app',[price('aws-lightsail-linux-4gb-frankfurt')+obj+pro,730*price('azure-b2ls-v2-westeurope')+50*az+100*eu,730*price('gcp-e2-standard-2-belgium')+50*gcp+100*cdn]],
  ['api-backend',[10*price('aws-lambda-requests-frankfurt'),10*price('azure-functions-flex-requests-westeurope'),10*price('gcp-cloud-run-requests-belgium')]],
  ['database-saas',[price('aws-lightsail-linux-16gb-frankfurt')+db,730*(price('azure-d4as-v5-westeurope')+price('azure-postgres-flex-b1ms-westeurope')),730*(price('gcp-e2-standard-4-belgium')+price('gcp-cloud-sql-custom-belgium'))]],
  ['static-site',[obj+pro,50*az+500*eu,50*gcp+500*cdn]],
  ['ai-gpu',[100*price('aws-sagemaker-g5-xlarge-training-frankfurt'),100*price('azure-nc24ads-a100-v4-westeurope')]],
  ['high-traffic',[price('aws-lightsail-linux-32gb-frankfurt')+pro,730*price('azure-d8as-v5-westeurope')+2000*eu,730*price('gcp-e2-standard-8-belgium')+2000*cdn]]
]
const names=['Amazon Web Services','Microsoft Azure','Google Cloud']
async function checkCld(p,lang,mobile){
  const hero=p.locator('.hero__trust')
  assert.equal(await hero.locator('a').getAttribute('href'),ref.source.url)
  const dates=await hero.locator('time').evaluateAll(xs=>xs.map(x=>x.dateTime))
  assert.deepEqual(dates.slice(0,3),[offers[0].verifiedAt,ref.rate.date,offers[0].verifiedAt])
  assert(dates[3]>=offers[0].verifiedAt && dates[3]<=new Date().toISOString().slice(0,10))
  assert((await hero.innerText()).includes(ref.rate.rate.toLocaleString(lang,{minimumFractionDigits:4,maximumFractionDigits:6})))
  await p.locator('a.button[href="#kur-deneyi"]').click()
  await p.locator('[data-age="30"]').click()
  await p.locator('[data-fx="2026-10-13"]').click()
  assert.equal(await p.locator('.lesson-feedback').getAttribute('data-result'),'correct')
  await p.locator('[data-age="31"]').click()
  await p.locator('[data-fx="none"]').click()
  assert.equal(await p.locator('.lesson-feedback').getAttribute('data-result'),'correct')
  await p.locator('.lesson-actions button').click()
  for(const [i,[id,totals]] of scenarios.entries()){
    if(i && mobile)await p.selectOption('.scenario-calculator select',id)
    if(i && !mobile)await p.locator('.scenario-tabs__tab').nth(i).click()
    await p.waitForTimeout(200)
    const values=await p.locator('.decision-summary__featured li.decision-summary__result').evaluateAll(xs=>
      Object.fromEntries(xs.map(x=>[x.querySelector('.decision-summary__identity strong').innerText,
        Number(x.querySelector('output').innerText.match(/(\d+)[.,](\d+)/).slice(1).join('.'))])))
    assert.equal(Object.keys(values).length,totals.length)
    totals.forEach((amount,j)=>assert(Math.abs(values[names[j]]-amount)<0.0051,id+' '+names[j]+' '+values[names[j]]+' vs '+amount))
  }
  for(const [i,count] of [7,6,5,5].entries()){
    await p.locator('.free-tier-guide__provider').nth(i).click()
    const rows=p.locator('.free-tier-guide__record')
    assert.equal(await rows.count(),count)
    assert.equal(await rows.locator('[data-status=current]').count(),count)
    assert.equal(await rows.locator('a[href^="https://"] time').count(),count)
  }
  await p.locator('.offer-explorer header button').click()
  await p.locator('.archive-count button').click()
  assert.equal(await p.locator('[data-offer]').count(),offers.length)
  assert.equal(await p.locator('[data-offer] [data-status=stale]').count(),0)
}
async function browse(){
  const browser=await chromium.launch()
  try{
    for(const width of [390,1440]) for(const lang of ['tr','en']){
      const mobile=width===390
      const ctx=await browser.newContext({viewport:{width,height:mobile?844:982},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'})
      const entry=await ctx.newPage()
      await entry.goto(site+(lang==='tr'?'/tr/':'/'),{waitUntil:'domcontentloaded'})
      for(const code of codes){
        const link=entry.locator('[data-learning-app='+code+']')
        const url=site+'/'+code+'/'+(code==='lcl'?lang+'/':'?lang='+lang)
        assert.equal(await link.getAttribute('href'),url)
        const pop=entry.waitForEvent('popup')
        await link.click()
        const p=await pop
        const errors=[]
        p.on('pageerror',e=>errors.push(e.message.slice(0,120)))
        await p.waitForLoadState('domcontentloaded')
        await p.locator('html[lang="'+lang+'"] h1:visible').first().waitFor()
        if(code==='cld')await checkCld(p,lang,mobile)
        await p.evaluate(()=>document.fonts.ready)
        const overflow=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
        assert(overflow<=1,code+' overflow '+overflow)
        assert.deepEqual(errors,[])
        results.checks.push({width,lang,code,url})
        console.log('Live',width,lang,code)
        await p.close()
      }
      await ctx.close()
    }
  }finally{await browser.close()}
}
async function verify(){
  const release=await readPortfolio()
  assert.equal(release.commit,expected)
  results.runId=release.runId
  const catalog=await online('/portfolio.json')
  for(const code of codes){
    const app=await readApplicationRelease(code,release)
    assert.equal(app.sha,catalog.applications.find(x=>x.code===code).releaseSha)
    results[code]=app
  }
  assert.deepEqual(await online('/weekly-data.json'),read('weekly-data.json'))
  assert.deepEqual(await online('/lcl/data/v1/catalog.json'),read('apps/lcl/public/data/v1/catalog.json'))
}
try {
  if(!process.argv.includes('--browser-only')){
    for(let i=0;i<10;i++){
      try{await verify();break}catch(error){
        if(i===9)throw error
        console.warn('Waiting for matching deployment:',error.message.slice(0,85))
        await delay(12000)
      }
    }
  }
  await browse()
}finally{
  writeFileSync(folder+'/live.json',JSON.stringify(results,null,2)+'\n')
}
