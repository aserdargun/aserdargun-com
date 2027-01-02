// Run this script from a directory with a symlink 'engine' to apps/dtr/src/engine.
// DTR release 1ad42c862e602cbf0367fe74991099e20ec032fb. Read-only synthetic runs.
import {scenarios} from './engine/scenarios'
import {createRun, stepRun, experiment} from './engine/run'
import {strict as assert} from 'node:assert'
import {writeFileSync} from 'node:fs'

const runs = []
for (const id of ['bias','resistance','mismatch','nominal']) {
  const scenario=scenarios.find(x=>x.id===id)!
  for (let seed=1; seed<=100; seed++) {
    const state=stepRun(createRun(scenario,seed),20)
    const branch=experiment(state).activeRecommendation!.branches.find(x=>x.action.id==='hold')!
    const after=stepRun(state,60)
    const future=after.frames.slice(21)
    const past=state.frames.map(x=>x.observation.flow!)
    assert.equal(future.length,60)
    assert.equal(past.length,21)
    assert(past.every(x=>typeof x==='number' && Number.isFinite(x)))
    future.forEach(({plant,observation,twin},n)=>{
      assert.equal(plant.t,branch.points[n].t)
      assert.equal(plant.t,observation.observedAt)
      assert.equal(plant.speed,branch.action.speed)
      assert.equal(plant.speed,0.85)
      assert.equal(observation.quality,'fresh')
      assert.equal(twin.flow,branch.points[n].flow)
    })
    runs.push({id,seed,past,sensor:future.map(x=>x.observation.flow),
      process:future.map(x=>x.plant.flow),twin:branch.points.map(x=>x.flow)})
  }
}
writeFileSync('traces.json',JSON.stringify(runs))
