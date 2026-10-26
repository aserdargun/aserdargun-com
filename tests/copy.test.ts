import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'

import { copy } from '../src/ui/copy'

const ROOT = resolve(__dirname, '..')
const UI = join(ROOT, 'src', 'ui')

/**
 * Every place the interface reaches for a sentence.
 *
 * The catalog is plain data and the interface is plain TSX, so the only way to
 * know which keys are actually said out loud is to read the interface.
 */
const uiSource = readdirSync(UI)
  .filter((file) => file.endsWith('.tsx') || file.endsWith('.ts'))
  .map((file) => readFileSync(join(UI, file), 'utf8'))
  .join('\n')

const referenced = new Set([...uiSource.matchAll(/copy\.(\w+)/g)].map((match) => match[1]))

/**
 * Every sentence in the catalog, however it is nested.
 *
 * Most keys are a plain { en, tr } pair; one holds a small group of them. A
 * sentence is checked wherever it sits.
 */
const leaves = (): { path: string; en: string; tr: string }[] => {
  const found: { path: string; en: string; tr: string }[] = []
  const walk = (node: unknown, path: string): void => {
    if (!node || typeof node !== 'object') return
    const value = node as Record<string, unknown>
    if (typeof value.en === 'string' && typeof value.tr === 'string') {
      found.push({ path, en: value.en, tr: value.tr })
      return
    }
    for (const [key, child] of Object.entries(value)) walk(child, `${path}.${key}`)
  }
  walk(copy, '')
  return found
}

describe('the bilingual copy catalog', () => {
  it('defines every key the interface asks for', () => {
    /* text() reads a language off the value, so a key that is not there throws
       while the panel is being rendered rather than failing the build. */
    const unknown = [...referenced].filter((key) => !(key in copy))
    expect(unknown, 'the interface asks for a sentence the catalog does not define').toEqual([])
  })

  it('has no sentence the interface never reaches', () => {
    /* A key nothing renders is a sentence nobody reads in either language: it
       cannot be checked against what the panel does, and it drifts. Two had
       already collected here — a cost model that the rendered note states
       more accurately, and a label the question above it replaced. */
    const dead = Object.keys(copy).filter((key) => !referenced.has(key))
    expect(dead, 'the catalog holds a sentence no screen shows').toEqual([])
  })

  it('has a sentence in both languages for every key', () => {
    for (const { path, en, tr } of leaves()) {
      expect(en.trim(), `${path}.en is empty`).not.toBe('')
      expect(tr.trim(), `${path}.tr is empty`).not.toBe('')
    }
  })

  it('keeps the units that matter in the language of their own side', () => {
    /* The working contract names the units and labels that have to read the
       same way in both languages: requests, seats, agreement share, and the
       measured versus self-reported distinction. A unit that reads "requests"
       on one side and "istek" on the other is right; a unit left in English
       on the Turkish side is not. */
    const units: readonly (readonly [string, string, string])[] = [
      ['requests', 'requests', 'istek'],
      ['quotaLeftToday', 'requests', 'istek'],
      ['seatsPerChoice', 'seats', 'koltuk'],
      ['seatsPerChoice', 'requests', 'istek'],
      ['seat', 'seat', 'koltuk'],
      ['agreement', 'agreement', 'uzlaşı'],
      ['dissentShare', 'share', 'payı'],
      ['measured', 'measured', 'ölçüldü'],
      ['selfReported', 'self-reported', 'beyanı'],
    ]
    for (const [key, en, tr] of units) {
      const value = copy[key as keyof typeof copy] as { en: string; tr: string }
      expect(value.en.toLowerCase(), `${key}.en has no "${en}"`).toContain(en)
      expect(value.tr.toLowerCase(), `${key}.tr has no "${tr}"`).toContain(tr)
      expect(value.en.toLowerCase(), `${key}.en carries the Turkish unit`).not.toContain(tr)
      expect(value.tr.toLowerCase(), `${key}.tr carries the English unit`).not.toContain(en)
    }
  })

  it('keeps Turkish out of the English side', () => {
    /* The interface is chrome, not quoted material: a Turkish sentence in the
       English slot is a mistranslation, never something to be shown. */
    for (const { path, en } of leaves()) {
      expect(en, `${path}.en carries Turkish letters`).not.toMatch(/[çğıöşüÇĞİÖŞÜ]/)
    }
  })
})
