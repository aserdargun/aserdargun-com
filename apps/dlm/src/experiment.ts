// Synthetic evidence and an inspectable scoring rule. No trained weights, labels
// or target answer are inputs to propose(). Both decoders receive the same prompt.
export const records = [
  { time: '08:00', code: 'P-101', value: 42, unit: 'm³/h', quantity: 'flow' },
  { time: '08:15', code: 'HX-2', value: 42, unit: '°C', quantity: 'temperature' },
] as const
export const fields = ['code', 'unit'] as const
export type Field = (typeof fields)[number]
export type Pair = Partial<Record<Field, string>>
export type Prompt = { time: (typeof records)[number]['time'] | null; value: number }
export type Settings = { prompt: Prompt; parallel: 1 | 2; remask: Field | 'off' }
export const defaults: Settings = { prompt: { time: '08:00', value: 42 }, parallel: 2, remask: 'unit' }

// Deliberately inconsistent local preferences create a dependency test.
// These are teaching points, not record frequencies or calibrated probabilities.
export const weights = { base: 1, bias: { 'P-101': 3, '°C': 2 } as Record<string, number>, time: 1, peer: 6 }

export function propose(field: Field, prompt: Prompt, visible: Pair) {
  const other = field === 'code' ? 'unit' : 'code'
  const candidates = records
    .filter((r) => r.value === prompt.value)
    .map((r) => {
      const token = r[field]
      const bias = weights.bias[token] ?? 0
      const time = Number(prompt.time === r.time) * weights.time
      const peer = Number(visible[other] === r[other]) * weights.peer
      return { token, bias, time, peer, score: weights.base + bias + time + peer }
    })
    .sort((a, b) => b.score - a.score)
  const total = candidates.reduce((sum, c) => sum + c.score, 0)
  if (!total) throw new Error('No record for this reading')
  return { field, candidates, total, token: candidates[0].token, confidence: candidates[0].score / total }
}

export type Proposal = ReturnType<typeof propose>
export type Frame = {
  pair: Pair
  proposals: Proposal[]
  selected: Field[]
  cleared?: Field
}

export const complete = (pair: Pair) => fields.every((field) => pair[field] !== undefined)

// Distance to ONE eligible row, ignoring empty positions. Without a timestamp,
// the two minimum edits in a mixed pair can be equally valid alternatives.
export function assess(pair: Pair, prompt: Prompt) {
  const eligible = records.filter(
    (r) => r.value === prompt.value && (prompt.time === null || prompt.time === r.time),
  )
  const differences = eligible.map((r) => fields.filter((f) => pair[f] !== undefined && pair[f] !== r[f]))
  const conflicts = Math.min(...differences.map((d) => d.length))
  const certain = fields.filter((f) => differences.every((d) => d.includes(f)))
  const source = complete(pair)
    ? records.find((r) => r.value === prompt.value && fields.every((f) => r[f] === pair[f]))
    : undefined
  const status = !complete(pair)
    ? 'partial'
    : !source
      ? 'mixed'
      : conflicts > 0
        ? 'other'
        : eligible.length > 1
          ? 'ambiguous'
          : 'supported'
  return { conflicts, certain, status, source }
}

function choose(previous: Frame, proposals: Proposal[], limit: number): Frame {
  const ranked = [...proposals].sort((a, b) => b.confidence - a.confidence)
  const selected = ranked.slice(0, limit)
  const pair = { ...previous.pair }
  for (const p of selected) pair[p.field] = p.token
  return { pair, proposals, selected: selected.map((p) => p.field) }
}

function start(): Frame {
  return { pair: {}, proposals: [], selected: [] }
}

export function autoregressive(prompt: Prompt) {
  const trace = [start()]
  for (const field of fields) {
    const previous = trace.at(-1)!
    // The template supplies 42 separately. Only earlier free tokens exist here.
    trace.push(choose(previous, [propose(field, prompt, previous.pair)], 1))
  }
  return trace
}

export function diffusion({ prompt, parallel, remask }: Settings) {
  const trace = [start()]
  let repaired = false
  while (true) {
    const previous = trace.at(-1)!
    if (complete(previous.pair)) {
      // At most one user-directed repair, only when no row contains the pair.
      if (repaired || remask === 'off' || assess(previous.pair, prompt).status !== 'mixed') break
      const pair = { ...previous.pair }
      delete pair[remask]
      trace.push({ pair, proposals: [], selected: [], cleared: remask })
      repaired = true
      continue
    }
    // Freeze the input before scoring ANY position. New peers are only
    // available on the next pass, even if both candidates are accepted.
    const proposals = fields.filter((f) => !previous.pair[f]).map((f) => propose(f, prompt, previous.pair))
    trace.push(choose(previous, proposals, parallel))
  }
  return trace
}

export function measure(trace: Frame[], prompt: Prompt) {
  const current = trace.at(-1)!
  const verdict = assess(current.pair, prompt)
  const steps = trace.filter((frame) => frame.proposals.length > 0).length
  const peak = Math.max(...trace.map((frame) => assess(frame.pair, prompt).conflicts))
  const mixedAt = trace.findIndex((frame) => assess(frame.pair, prompt).status === 'mixed')
  const firstPair = trace.find((frame) => complete(frame.pair))?.pair
  return { ...verdict, steps, peak, current, mixedAt, firstPair }
}

export function lastChoice(trace: Frame[], field: Field) {
  const frame = trace.findLast((f) => f.selected.includes(field) || f.cleared === field)
  return frame?.proposals.find((p) => p.field === field)
}
