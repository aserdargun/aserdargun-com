// Split the original package by time and purpose. Only the audit page loads process values.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'

function original(file, digest) {
  const bytes = readFileSync(new URL(file, import.meta.url))
  assert.equal(createHash('sha256').update(bytes).digest('hex'), digest, file)
  return JSON.parse(bytes)
}
const runs = original('traces.json', 'c73874ceddd55bfde9219933ac32e13252dfce3cce5dc714e9fb131e3ceb12b3')
const preds = original('predictions.json', '0904c0c22ffd50db03c3f1aa2306e16338e8c31982a6f87baa572dbef7bd33c4')
const inputs = {},
  sensors = {},
  processFlows = {}
for (const [index, { id, seed, past, twin, sensor, process }] of runs.entries()) {
  const key = id + '/' + seed
  const pred = preds[index]
  assert.equal(pred.id + '/' + pred.seed, key)
  assert.ok(!inputs[key])
  inputs[key] = { past, twin, chronos: pred.p50 }
  sensors[key] = sensor
  processFlows[key] = process
}
mkdirSync('.generated', { recursive: true })
for (const [file, data] of Object.entries({ inputs, sensors, processFlows })) {
  writeFileSync('.generated/' + file + '.json', JSON.stringify(data))
}
