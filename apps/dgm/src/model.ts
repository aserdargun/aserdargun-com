// A period is a path, # a wall. Positions index the same grid for the solver and renderer.
export const mazes = [
  ['S...#...G', '###.#.###', '#...#...#', '#.#####.#', '#.......#'],
  ['#...#...#', '#.#.#.#.#', 'S.#...#.G', '#.###.###', '#...#...#'],
  ['##...#...', '##.#.#.#.', 'S..#...#.', '##.######', 'G..######'],
  ['#....####', '#.##.####', 'S.##...##', '#.#######', '#.......G'],
  ['##.......', '##.#####.', 'S.....##G', '##.######', '##....###'],
  ['...#....G', '.#.#.####', 'S#.....##', '##.###.##', '##...#.##'],
]
export const limit = 28

// Neighbours differ by a single capability. Returning along a trail needs a trail.
export const agents = {
  A: { compass: false, trail: false, backtrack: false },
  B: { compass: true, trail: false, backtrack: false },
  C: { compass: false, trail: true, backtrack: false },
  D: { compass: true, trail: true, backtrack: false },
  E: { compass: false, trail: true, backtrack: true },
  F: { compass: true, trail: true, backtrack: true },
}
export type Id = keyof typeof agents
export type Tool = keyof typeof agents.A
export const ids = Object.keys(agents) as Id[]
export const tools: Tool[] = ['compass', 'trail', 'backtrack']
export function changes(from: Id, to: Id) {
  return tools.filter((key) => agents[from][key] !== agents[to][key])
}
export function neighbours(id: Id) {
  return ids.filter((next) => changes(id, next).length === 1)
}

export function solve(maze: string[], id: Id, budget = limit) {
  const layout = maze.join('')
  const width = maze[0].length
  const start = layout.indexOf('S'),
    goal = layout.indexOf('G')
  const { compass, trail, backtrack } = agents[id]
  const distance = (p: number, q: number) =>
    Math.abs((p % width) - (q % width)) + Math.abs(Math.floor(p / width) - Math.floor(q / width))
  const path = [start],
    stack = [start],
    seen = new Set([start])
  const returns: number[] = []
  while (path.length <= budget && path.at(-1) !== goal) {
    const here = path.at(-1)!
    const open = [here + 1, here - width, here + width, here - 1].filter(
      (p) =>
        p >= 0 &&
        p < layout.length &&
        layout[p] !== '#' &&
        distance(here, p) === 1 &&
        (trail ? !seen.has(p) : p !== path.at(-2)),
    )
    if (compass) open.sort((a, b) => distance(a, goal) - distance(b, goal))
    if (open.length) {
      const next = open[0]
      path.push(next)
      if (trail) {
        seen.add(next)
        stack.push(next)
      }
    } else if (backtrack && stack.length > 1) {
      stack.pop()
      returns.push(path.length)
      path.push(stack.at(-1)!)
    } else break
  }
  return { path, returns, goal, solved: path.at(-1) === goal }
}
export const runs = (id: Id) => mazes.map((maze) => solve(maze, id))
const scores = new Map(ids.map((id) => [id, runs(id).filter((run) => run.solved).length]))
export const score = (id: Id) => scores.get(id)!

export type Entry = { id: Id; parent?: Id }
export const opening: Entry[] = [{ id: 'A' }, { id: 'B', parent: 'A' }, { id: 'C', parent: 'A' }]

// One archive entry per capability set. An attempt still costs one trial if it repeats.
export function evaluate(archive: Entry[], parent: Id, candidate: Id, editable = true) {
  if (!archive.some((entry) => entry.id === parent) || !neighbours(parent).includes(candidate)) {
    throw new Error('Choose one change to an archived agent')
  }
  if (!editable) return { archive, reason: 'editor' as const }
  if (archive.some((entry) => entry.id === candidate)) return { archive, reason: 'repeat' as const }
  return { archive: [...archive, { id: candidate, parent }], reason: 'added' as const }
}

// Zhang et al., v3, Appendix C.2, equations 1–7. One draw per trial in this lab.
export function distribution(archive: Entry[]) {
  const weights = archive.map(({ id }) => {
    const fraction = score(id) / mazes.length
    const children = archive.filter((entry) => entry.parent === id).length
    const weight = fraction === 1 ? 0 : 1 / ((1 + Math.exp(-10 * (fraction - 0.5))) * (1 + children))
    return { id, children, weight }
  })
  const total = weights.reduce((n, item) => n + item.weight, 0)
  return weights.map((item) => ({ ...item, probability: total ? item.weight / total : 0 }))
}
export function sample(archive: Entry[], draw: number) {
  const eligible = distribution(archive).filter((item) => item.probability > 0)
  if (!eligible.length) throw new Error('No eligible parent')
  for (const { id, probability } of eligible) {
    draw -= probability
    if (draw < 0) return id
  }
  return eligible.at(-1)!.id
}
export function best(archive: Entry[]) {
  return archive.reduce((a, b) => (score(a.id) > score(b.id) ? a : b)).id
}
export const trials = 8
export function race(seed: number, weighted: boolean) {
  // Reproducible paired draws. Greedy consumes the same draws and ignores the first.
  let state = seed
  const random = () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 2 ** 32
  }
  let archive: Entry[] = [{ id: 'A' }]
  const history = []
  for (let round = 1; round <= trials; round++) {
    const pick = random(),
      edit = random()
    const parent = weighted ? sample(archive, pick) : best(archive)
    const options = neighbours(parent)
    const candidate = options[Math.floor(edit * options.length)]
    const result = evaluate(archive, parent, candidate)
    archive = result.archive
    const leader = best(archive)
    history.push({ round, parent, candidate, leader, reason: result.reason, archive })
    if (score(leader) === mazes.length) break
  }
  return history
}
