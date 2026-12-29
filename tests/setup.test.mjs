import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, realpathSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { tmpdir } from 'node:os'
import { setTimeout as delay } from 'node:timers/promises'

test('Codex offers reproducible setup, Run, Validate and Stop', () => {
  const config = readFileSync('.codex/environments/environment.toml', 'utf8')
  assert.match(config, /version = 1[\s\S]*npm ci && npx playwright install chromium/)
  assert.deepEqual(
    [...config.matchAll(/name = "(.+)"\nicon = ".+"\ncommand = "(.+)"/g)].map((m) => m.slice(1)),
    [
      ['Run', 'npm run dev:codex'],
      ['Validate', 'npm run validate:codex'],
      ['Stop', 'npm run stop'],
    ],
  )
})

for (const own of [false, true])
  test(
    own ? 'stop terminates only this checkout and is repeatable' : 'foreign listener survives stop',
    async (t) => {
      const service = spawn(
        process.execPath,
        [
          '-e',
          `const s = require("net").createServer(); s.listen(0,"127.0.0.1",()=>console.log(s.address().port))`,
        ],
        { cwd: realpathSync(own ? '.' : tmpdir()) },
      )
      t.after(() => {
        if (service.exitCode === null && !service.signalCode) service.kill()
      })
      const [data] = await once(service.stdout, 'data')
      const stop = async () => {
        const p = spawn(process.execPath, ['scripts/stop.mjs'], {
          env: { ...process.env, JPA_PORT: String(data).trim() },
        })
        let output = ''
        p.stderr.on('data', (b) => (output += b))
        const [code] = await once(p, 'close')
        if (!own) assert.match(output, /Refusing/)
        assert.equal(code, own ? 0 : 1, output)
      }
      await stop()
      await delay(30)
      assert.equal(service.signalCode, own ? 'SIGTERM' : null)
      if (own) await stop()
    },
  )
