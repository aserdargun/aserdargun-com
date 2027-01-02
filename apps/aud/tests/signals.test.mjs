import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import {
  calibrate,
  channels,
  counts,
  evaluate,
  features,
  rate,
  subtract,
  synth,
  trials,
} from '../src/pump.ts'
import { seconds, sequence, wave, readWave } from '../src/audio.ts'
import { size, spectrum } from '../src/spectrum.ts'

const observations = JSON.parse(readFileSync('src/transcripts.json'))
for (const lang of ['tr', 'en']) {
  test(lang + ' · dry, mixed and reply PCM, recorded STT identities and added latency', () => {
    const clips = {}
    for (const key of ['clean', 'noisy', 'code', 'speed', 'unit']) {
      const bytes = readFileSync('public/audio/' + lang + '-' + key + '.wav')
      const clip = (clips[key] = readWave(Uint8Array.from(bytes).buffer))
      assert.ok(seconds(clip) > 2 && seconds(clip) < 10)
      assert.ok(clip.audio.every((x) => Math.abs(x) < 1))
      assert.ok(clip.audio.some((x) => Math.abs(x) > 0.3))
      assert.deepEqual(Buffer.from(wave(clip)), bytes)
      if (key === 'clean' || key === 'noisy') {
        const record = observations[lang][key]
        assert.equal(createHash('sha256').update(bytes).digest('hex'), record.sha256)
        assert.match(record.text, /1500/)
      }
    }
    assert.equal(clips.clean.audio.length, clips.noisy.audio.length)
    assert.notDeepEqual(clips.clean.audio, clips.noisy.audio)
    const delayed = readWave(wave(clips.unit, 1.5)).audio
    assert.ok(delayed.slice(0, 24000).every((x) => x === 0))
    assert.deepEqual(delayed.slice(24000), clips.unit.audio)
  })
}
test('truncated or unrelated files fail closed', () => {
  assert.throws(() => readWave(new ArrayBuffer(20)))
  assert.throws(() => readWave(new ArrayBuffer(96)))
})
test('synchronized audio and vibration change independently from room noise', () => {
  const pump = (room, pulses) => synth({ seed: 103, room, pulses })
  const a = pump('quiet', false),
    b = pump('tool', false),
    c = pump('tool', true)
  assert.deepEqual(a.vibration, b.vibration)
  assert.notDeepEqual(a.audio, b.audio)
  assert.notDeepEqual(b.vibration, c.vibration)
  assert.deepEqual(c, pump('tool', true))
  assert.equal(seconds(sequence(a, b)), 6.64)
  const diff = subtract(c, b)
  assert.ok(subtract(a, a).audio.every((x) => x === 0))
  const dry = subtract(pump('quiet', true), a)
  assert.ok(diff.audio.every((x, i) => Math.abs(x - dry.audio[i]) < 1e-6))
  assert.deepEqual(diff.vibration, dry.vibration)
  for (const x of [diff.audio, diff.vibration]) {
    for (let k = 0; k < 10; k++) {
      const start = k * 2560 + 1280
      assert.ok(x.slice(start, start + 160).some((v) => Math.abs(v) > 0.08))
      assert.ok(x.slice(start - 160, start).every((v) => Math.abs(v) < 0.02))
    }
  }
})
test('FFT and detector recover known amplitudes and frequencies', () => {
  const tone = (hz) =>
    Float32Array.from({ length: rate }, (_, i) => 0.5 * Math.sin((2 * Math.PI * hz * i) / rate))
  const audio = tone(875),
    vibration = tone(200)
  const bins = spectrum(audio, 2048)
  const peak = Math.max(...bins)
  assert.equal((bins.indexOf(peak) * rate) / size, 875)
  assert.ok(Math.abs(peak - 0.5) < 1e-6)
  const f = features({ rate, audio, vibration })
  assert.ok(Math.abs(f.sound - 0.5) < 1e-6 && Math.abs(f.sensor - 0.5) < 1e-6)
})
test('paired held-out counts, fusion, threshold tradeoff and no clipping', () => {
  const baseline = calibrate()
  const known = trials(false, baseline)
  const unseen = trials(true, baseline)
  for (const [i, { trial, scores }] of unseen.entries()) {
    assert.ok(trial.seed > 32 && trial.room === 'tool')
    assert.equal(known[i].scores.sensor, scores.sensor)
    assert.equal(known[i].trial.seed, trial.seed)
    assert.equal(known[i].trial.pulses, trial.pulses)
    assert.ok(synth(trial).audio.every((x) => Math.abs(x) < 1))
    assert.equal(scores.both, (scores.sound + scores.sensor) / 2)
    assert.deepEqual(evaluate(synth(trial), baseline), scores)
  }
  for (const [data, expected] of [
    [
      known,
      [
        [0, 7],
        [0, 6],
        [0, 4],
      ],
    ],
    [
      unseen,
      [
        [15, 2],
        [0, 6],
        [5, 3],
      ],
    ],
  ]) {
    channels.forEach((key, i) => {
      const [falseAlarms, misses] = expected[i]
      assert.deepEqual(counts(data, key, 2), { falseAlarms, misses, negatives: 24, positives: 24 })
      for (let k = 6; k <= 60; k++) {
        const before = counts(data, key, (k - 1) / 10),
          after = counts(data, key, k / 10)
        assert.ok(after.falseAlarms <= before.falseAlarms && after.misses >= before.misses)
      }
    })
  }
})
