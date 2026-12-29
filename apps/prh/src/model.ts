export type Vec = [number, number]
// Hand-coded features in object order: apple, ball, mug, book. Every pair
// contains a red item followed by a different colour. No image model is used.
export const features: Vec[] = [
  [-1.5, -0.95],
  [-1.44, 0.87],
  [-0.56, -1.1],
  [-0.48, 1.02],
  [0.53, -0.92],
  [0.43, 1.1],
  [1.37, -1.04],
  [1.57, 0.92],
]
export const shuffled = [4, 0, 7, 2, 1, 6, 3, 5]
export const encode = (weight: number, angle = 0): Vec[] => {
  const a = (angle * Math.PI) / 180
  return features.map(([kind, colour]) => {
    const x = kind * (0.25 + weight / 75),
      y = colour * (0.25 + (100 - weight) / 75)
    return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]
  })
}
export const distance = ([a, b]: Vec, [x, y]: Vec) => Math.hypot(a - x, b - y)
export function neighbours(x: Vec[], k: number) {
  if (k < 1 || k >= x.length || !Number.isInteger(k)) throw RangeError('invalid k')
  return x.map((p, i) =>
    x
      .map((q, j) => ({ j, d: distance(q, p) }))
      .filter((n) => n.j !== i)
      .sort((a, b) => (Math.abs(a.d - b.d) < 1e-10 ? a.j - b.j : a.d - b.d))
      .slice(0, k)
      .map((n) => n.j),
  )
}
export function compare(x: Vec[], y: Vec[], k: number) {
  if (x.length !== y.length) throw RangeError('unpaired')
  const a = neighbours(x, k),
    b = neighbours(y, k)
  const hits = a.map((list, i) => list.filter((j) => b[i].includes(j)))
  const overlap = hits.reduce((sum, list) => sum + list.length, 0) / (a.length * k)
  return { a, b, hits, overlap, chance: k / (x.length - 1), cka: linearCKA(x, y) }
}
function center(x: Vec[]) {
  const means = [0, 1].map((j) => x.reduce((s, row) => s + row[j], 0) / x.length)
  return x.map(([a, b]): Vec => [a - means[0], b - means[1]])
}
function squared(x: Vec[], y: Vec[]) {
  let sum = 0
  for (const i of [0, 1]) for (const j of [0, 1]) sum += x.reduce((s, row, k) => s + row[i] * y[k][j], 0) ** 2
  return sum
}
export function linearCKA(x: Vec[], y: Vec[]) {
  if (x.length !== y.length || !x.length) throw RangeError('invalid samples')
  const a = center(x),
    b = center(y),
    denom = Math.sqrt(squared(a, a) * squared(b, b))
  return denom < 1e-12 ? null : Math.min(1, squared(a, b) / denom)
}

// Uniform cycle. P(i,i)=stay, P(i,i±1)=(1-stay)/2. The first two nonconstant
// Fourier modes give the centered, whitened two-dimensional population solution.
export const ring: Vec[] = Array.from({ length: 8 }, (_, i) => [
  Math.SQRT2 * Math.cos((i * Math.PI) / 4),
  Math.SQRT2 * Math.sin((i * Math.PI) / 4),
])
export const altOrder = [0, 1, 6, 4, 3, 5, 2, 7]
export const turn = ([x, y]: Vec, deg: number, mirror = false): Vec => {
  const a = (deg * Math.PI) / 180,
    v = mirror ? -y : y
  return [x * Math.cos(a) - v * Math.sin(a), x * Math.sin(a) + v * Math.cos(a)]
}
// Compare the best rotation and the best reflected rotation in 2D.
// The fit uses only the two anchor rows. Errors are measured on six fresh rows.
export function fit(from: Vec[], to: Vec[]) {
  const candidates = [false, true].map((mirror) => {
    let dot = 0,
      cross = 0
    from.forEach(([x, y], i) => {
      const [u, v] = to[i],
        z = mirror ? -y : y
      dot += x * u + z * v
      cross += x * v - z * u
    })
    return { angle: (Math.atan2(cross, dot) * 180) / Math.PI, mirror, agreement: Math.hypot(dot, cross) }
  })
  return candidates.sort((a, b) => b.agreement - a.agreement)[0]
}
export function ringLab(mode: number, mirror: boolean, correction: number | null) {
  const b = ring.map((_, i) => turn(ring[mode === 0 ? i : altOrder[i]], 65, mirror))
  const solution = fit(b.slice(0, 2), ring.slice(0, 2))
  const aligned = b.map((p) => turn(p, correction ?? solution.angle, correction === null && solution.mirror))
  const errors = aligned.map((p, i) => distance(p, ring[i]))
  const stay = mode === 2 ? 1 : 0.5
  const mu = (j: number) => stay + (1 - stay) * Math.cos((j * Math.PI) / 4)
  return {
    b,
    aligned,
    errors,
    solution,
    gap: mu(1) - mu(2),
    rmse: Math.sqrt(errors.slice(2).reduce((s, x) => s + x * x, 0) / 6),
  }
}
