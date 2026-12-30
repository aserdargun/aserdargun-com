// Reuse the research scanner and this run's bodies. Do not touch the reviewed registry.
import { readFileSync, writeFileSync, rmSync } from 'node:fs'
import { resolve } from 'node:path'
import { randomUUID, createHash } from 'node:crypto'
import { scanSources } from '../../apps/wfm/scripts/research/scan.mjs'
import { researchInbox } from '../../apps/wfm/scripts/research/lib/inbox-path.mjs'

const meta = JSON.parse(readFileSync(resolve(process.env.WEEKLY_REPORT,'sources.json')))
const inboxDir = resolve(researchInbox, 'weekly-'+randomUUID())
try {
  const result = await scanSources({
    registryPath: 'apps/wfm/research/sources.json',
    inboxDir,
    fetchImpl: async url => {
      const record = meta[url]
      if (!record?.sha256) return new Response(null,{status:503})
      const key = createHash('sha256').update(url).digest('hex')
      const body = readFileSync(resolve(process.env.WEEKLY_WORK,'portfolio',key))
      if (createHash('sha256').update(body).digest('hex') !== record.sha256) throw Error('Invalid body')
      if (!/<html/i.test(body.toString('utf8',0,3000))) throw Error('Unexpected content type')
      return new Response(body,{headers:{'content-type':'text/html'}})
    }
  })
  writeFileSync(resolve(process.env.WEEKLY_REPORT,'wfm.json'),JSON.stringify(result,null,2)+'\n')
  console.log('WFM',result.scanned, 'examined,',result.candidates.length, 'review candidates,',result.failures.length, 'unavailable')
} finally {
  rmSync(inboxDir,{recursive:true,force:true})
}
