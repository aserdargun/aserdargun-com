// Three handcrafted, unit-range coordinates. No pretrained weights.
export function describePatch(data: ArrayLike<number>, width: number) {
  const gray: number[] = []
  let red = 0,
    light = 0,
    grad = 0,
    edges = 0
  for (let i = 0; i < data.length; i += 4) {
    const [r, g, b] = [data[i] / 255, data[i + 1] / 255, data[i + 2] / 255]
    const y = (r * 3 + g * 6 + b) / 10
    const j = gray.length
    if (j % width !== 0) {
      grad += Math.abs(y - gray[j - 1])
      edges++
    }
    if (j >= width) {
      grad += Math.abs(y - gray[j - width])
      edges++
    }
    light += y
    red += Math.max(0, r - (g + b) / 2)
    gray.push(y)
  }
  return [light / gray.length, red / gray.length, grad / Math.max(1, edges)]
}

export function estimate(tiles: number[][], index: number) {
  const neighbors = tiles.filter(
    (_, i) => Math.abs((i % 7) - (index % 7)) + Math.abs(Math.floor(i / 7) - Math.floor(index / 7)) === 1,
  )
  return [0, 1, 2].map((k) => neighbors.reduce((s, v) => s + v[k], 0) / neighbors.length)
}

// A small joint-embedding predictive model on synthetic one-dimensional tracks.
// The fixed coefficient of x anchors the coordinate system, ruling out a constant encoder.
// theta learns how much of the unpredictable light variation to keep.
type Model = { theta: number; teacher: number; w: number; loss: number }
const encode = (pos: number, light: number, theta: number) => (pos - 12) / 12 + theta * light
const dataset: number[][] = []
for (const x of [7, 11, 16])
  for (const speed of [-3, -2, -1, 1, 2, 3])
    for (const a of [-1, 1])
      for (const b of [-1, 1]) for (const c of [-1, 1]) dataset.push([x, speed, a, b, c])

export function fit(steps: number, initial?: Model) {
  const result: Model[] = []
  let theta = initial?.theta ?? 0.12,
    teacher = initial?.teacher ?? theta,
    w = initial?.w ?? 0
  for (let i = 0; i <= steps; i++) {
    let loss = 0,
      dTheta = 0,
      dW = 0
    for (const [x, v, a, b, c] of dataset) {
      const first = encode(x, a, theta),
        second = encode(x + v, b, theta)
      const target = encode(x + 2 * v, c, teacher)
      const error = second + w * (second - first) - target
      loss += error * error
      // No derivative through the teacher.
      dTheta += 2 * error * (b + w * (b - a))
      dW += 2 * error * (second - first)
    }
    const n = dataset.length
    result.push({ theta, teacher, w, loss: loss / n })
    theta -= (0.07 * dTheta) / n
    w -= (0.9 * dW) / n
    teacher = 0.94 * teacher + 0.06 * theta
  }
  return result
}

export function forecast(model: Model, x: number, v: number, stop: boolean) {
  // A new brightness pattern, outside the training combinations.
  const first = encode(x, 0.5, model.theta),
    second = encode(x + v, -0.5, model.theta)
  const target = encode(x + (stop ? v : 2 * v), 0.25, model.teacher)
  const prediction = second + model.w * (second - first)
  return { prediction: 12 * (1 + prediction), target: 12 * (1 + target) }
}

export function simulate(x: number, action: number, steps: number, friction: number) {
  return Math.max(0, Math.min(10, x + steps * action * (1 - friction)))
}
export function plan(x: number, goal: number, steps: number, friction: number) {
  return [-2, -1, 0, 1, 2]
    .map((action) => {
      const end = simulate(x, action, steps, friction)
      return { action, end, cost: (end - goal) ** 2 }
    })
    .sort((a, b) => a.cost - b.cost || Math.abs(a.action) - Math.abs(b.action))
}
