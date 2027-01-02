// Synthetic plant. Audio, vibration and room have separate seeded sources.
// Never pass a generator label to the feature extractor or its decision rule.
export type Room = 'quiet' | 'fan' | 'tool'
export type Trial = { seed: number; room: Room; pulses: boolean }
export type Clip = { rate: number; audio: Float32Array; vibration?: Float32Array }
export type Pump = Required<Clip>
export const channels = ['sound', 'sensor', 'both'] as const
export type Channel = (typeof channels)[number]
export const rate = 8000
export const duration = 3.2
const length = duration * rate
const turn = (2 * Math.PI) / rate

function random(seed: number) {
  let n = Math.imul(seed ^ (seed >>> 16), 0x45d9f3b)
  n = Math.imul(n ^ (n >>> 16), 0x45d9f3b)
  n ^= n >>> 16
  return () => {
    n = (Math.imul(1664525, n) + 1013904223) >>> 0
    return n / 4294967296
  }
}

// All frequencies are integer Hz. Reuse one second of each carrier.
function sine(hz: number) {
  return Float32Array.from({ length: rate }, (_, i) => Math.sin(hz * turn * i))
}
const [shaft, motor, blade, harmonic, ring, body, hiss, blower] = [
  25, 100, 150, 300, 875, 200, 1420, 390,
].map(sine)

export function synth({ seed, room, pulses }: Trial): Pump {
  const rng = random(Math.imul(seed, 2654435761))
  const ambient = random(seed ^ 0x99884433)
  const hum = 0.012 + rng() * 0.032
  const base = 0.02 + rng() * 0.05
  // Coupling varies from run to run. Weak impulses can hide in one channel.
  const acoustic = 0.012 + rng() ** 1.6 * 0.255
  const contact = 0.02 + rng() ** 1.6 * 0.44
  const energy = 0.009 + rng() * 0.071
  const audio = new Float32Array(length)
  const vibration = new Float32Array(length)
  let low = 0
  for (let i = 0; i < length; i++) {
    const k = i % rate
    const t = i / rate
    const fade = Math.min(1, i / 100, (length - 1 - i) / 100)
    const noise = rng() * 2 - 1
    const air = ambient() * 2 - 1
    low += 0.2 * (noise - low)
    // One short decaying impact every eight turns, at a fixed 1,500 rpm.
    const age = ((i + 1280) % 2560) / rate
    const strike = pulses ? Math.exp(-age / 0.036) : 0
    const tool = Math.exp(-((t + 0.21) % 0.49) / 0.102)
    const background =
      room === 'quiet'
        ? 0
        : room === 'fan'
          ? 0.069 * blower[k] + 0.079 * air
          : 0.077 * air + tool * (energy * ring[k] + 0.155 * air + 0.056 * hiss[k])
    const pump =
      0.072 * motor[k] + 0.083 * blade[k] + 0.038 * harmonic[k] + 0.114 * low + 0.016 * noise + hum * ring[k]
    audio[i] = fade * (pump + background + acoustic * strike * (ring[k] + 0.4 * noise + 0.32 * hiss[k]))
    vibration[i] =
      fade *
      (0.091 * shaft[k] + 0.038 * motor[k] + (base + contact * strike) * body[k] + (rng() - 0.5) * 0.05)
  }
  return { rate, audio, vibration }
}

const frame = rate * 0.04
// Single-bin DFT. Both target frequencies complete an integer number of
// cycles per frame. Average the strongest ten of the 80 frames.
function feature(samples: Float32Array, wave: Float32Array, cos: Float32Array) {
  const levels: number[] = []
  for (let offset = 0; offset + frame <= samples.length; offset += frame) {
    let real = 0,
      imag = 0
    for (let i = 0; i < frame; i++) {
      const x = samples[offset + i]
      real += x * cos[i]
      imag += x * wave[i]
    }
    levels.push((2 * Math.hypot(real, imag)) / frame)
  }
  return (
    levels
      .sort((a, b) => b - a)
      .slice(0, 10)
      .reduce((a, b) => a + b, 0) / 10
  )
}

const cosine = (hz: number) => Float32Array.from({ length: frame }, (_, i) => Math.cos(turn * hz * i))
const ringCos = cosine(875)
const bodyCos = cosine(200)

export function features({ audio, vibration }: Pump) {
  return { sound: feature(audio, ring, ringCos), sensor: feature(vibration, body, bodyCos) }
}

function stats(values: number[]) {
  const mean = values.reduce((s, x) => s + x, 0) / values.length
  const sd = Math.sqrt(values.reduce((s, x) => s + (x - mean) ** 2, 0) / values.length)
  return { mean, sd }
}
export function calibrate() {
  const normal = Array.from({ length: 32 }, (_, i) =>
    features(synth({ seed: i + 1, room: i % 2 ? 'fan' : 'quiet', pulses: false })),
  )
  return { sound: stats(normal.map((x) => x.sound)), sensor: stats(normal.map((x) => x.sensor)) }
}
export type Baseline = ReturnType<typeof calibrate>
export function evaluate(signal: Pump, baseline: Baseline) {
  const value = features(signal)
  const sound = (value.sound - baseline.sound.mean) / baseline.sound.sd
  const sensor = (value.sensor - baseline.sensor.mean) / baseline.sensor.sd
  return { value, sound, sensor, both: (sound + sensor) / 2 }
}
export type Scores = ReturnType<typeof evaluate>
export function trials(unseen: boolean, baseline: Baseline) {
  // Paired tests. Every seed contributes a steady and a changed pump.
  return Array.from({ length: 48 }, (_, i) => {
    const seed = 101 + Math.floor(i / 2)
    const trial: Trial = { seed, room: unseen ? 'tool' : seed % 2 ? 'fan' : 'quiet', pulses: i % 2 === 1 }
    return { trial, scores: evaluate(synth(trial), baseline) }
  })
}
export function counts(rows: ReturnType<typeof trials>, channel: Channel, threshold: number) {
  let falseAlarms = 0,
    misses = 0,
    positives = 0
  for (const { trial, scores } of rows) {
    const detected = scores[channel] >= threshold
    if (trial.pulses) positives++
    if (detected && !trial.pulses) falseAlarms++
    if (!detected && trial.pulses) misses++
  }
  return { falseAlarms, misses, positives, negatives: rows.length - positives }
}

// Only the controlled renderer gives us phase-aligned nuisance signals.
export function subtract(b: Pump, a: Pump): Pump {
  return {
    rate: b.rate,
    audio: b.audio.map((x, i) => x - a.audio[i]),
    vibration: b.vibration.map((x, i) => x - a.vibration[i]),
  }
}
