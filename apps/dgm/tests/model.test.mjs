import assert from 'node:assert/strict'
import test from 'node:test'
import {
  ids,
  mazes,
  solve,
  runs,
  score,
  limit,
  opening,
  changes,
  neighbours,
  evaluate,
  distribution,
  sample,
  race,
  trials,
} from '../src/model.ts'

test('every move follows the drawn corridors, including moves back along the trail', () => {
  for (const maze of mazes) {
    const width = maze[0].length
    const layout = maze.join('')
    assert.ok(maze.every((row) => row.length === width))
    assert.equal(layout.match(/S/g).length, 1)
    assert.equal(layout.match(/G/g).length, 1)
    for (const id of ids) {
      const { path, returns, solved } = solve(maze, id)
      assert.equal(path[0], layout.indexOf('S'))
      assert.equal(solved, layout[path.at(-1)] === 'G')
      assert.ok(path.length - 1 <= limit)
      path.forEach((p, i) => {
        assert.match(layout[p], /[.SG]/)
        if (!i) return
        const q = path[i - 1]
        assert.equal(
          Math.abs((p % width) - (q % width)) + Math.abs(Math.floor(p / width) - Math.floor(q / width)),
          1,
        )
        if (returns.includes(i)) assert.ok(path.slice(0, i).includes(p))
      })
    }
  }
  assert.deepEqual(ids.map(score), [2, 4, 2, 4, 5, 6])
  assert.equal(solve(['S#', '#G'], 'B').solved, false)
  assert.equal(solve(['SG'], 'A', 0).solved, false)
  assert.equal(solve(['SG'], 'A', 1).solved, true)
  assert.equal(solve(['#S', 'G#'], 'A').solved, false)
  assert.equal(runs('E')[3].path.length - 1, limit)
  assert.ok(runs('E')[4].returns.length > 0)
})
test('an uneditable copy or duplicate cannot grow the archive, lower scores can', () => {
  assert.equal(evaluate(opening, 'C', 'E', false).reason, 'editor')
  assert.equal(evaluate(opening, 'A', 'B').archive, opening)
  assert.throws(() => evaluate(opening, 'A', 'E'))
  assert.throws(() => evaluate(opening, 'E', 'F'))
  const next = evaluate(opening, 'C', 'E').archive
  assert.equal(next.length, 4)
  assert.equal(opening.length, 3)
  assert.deepEqual(changes('C', 'E'), ['backtrack'])
  assert.ok(score('C') < score('B') && score('E') > score('B'))
  assert.equal(evaluate(evaluate([{ id: 'E' }], 'E', 'C').archive, 'C', 'A').archive.length, 3)
})
test('parent sampling follows appendix C.2, including the eligibility mask', () => {
  const [a, b, c, f] = distribution([...opening, { id: 'F' }])
  assert.equal(a.children, 2)
  assert.ok(Math.abs(a.weight * 3 - c.weight) < 1e-12)
  assert.ok(Math.abs(b.weight - 1 / (1 + Math.exp(-10 * (4 / 6 - 0.5)))) < 1e-12)
  assert.equal(f.probability, 0)
  assert.ok(Math.abs(a.probability + b.probability + c.probability - 1) < 1e-12)
  assert.equal(sample(opening, 0), 'A')
  assert.equal(sample(opening, 0.5), 'B')
  assert.equal(sample(opening, 0.999), 'C')
  assert.throws(() => sample([{ id: 'F' }], 0))
})
test('paired runs share the initial trial, count repeats and allow either policy to win', () => {
  const outcomes = new Set()
  for (let seed = 1; seed <= 100; seed++) {
    const pair = [race(seed, true), race(seed, false)]
    assert.deepEqual(pair[0][0], pair[1][0])
    for (const [index, log] of pair.entries()) {
      assert.deepEqual(log, race(seed, !index))
      assert.ok(log.length <= trials)
      assert.ok(log.length === trials || score(log.at(-1).leader) === mazes.length)
      let last = 'A'
      for (const entry of log) {
        assert.ok(neighbours(entry.parent).includes(entry.candidate))
        assert.ok(score(entry.leader) >= score(last))
        if (index) assert.equal(entry.parent, last)
        last = entry.leader
      }
    }
    outcomes.add(Math.sign(score(pair[0].at(-1).leader) - score(pair[1].at(-1).leader)))
  }
  assert.equal(outcomes.size, 3)
})
