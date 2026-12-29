import test from 'node:test'
import assert from 'node:assert/strict'
import { papers, url, findPapers, normal } from '../src/sources.ts'
test('unique primary records and bilingual reading notes', () => {
  assert.equal(papers.length, 12)
  assert.equal(new Set(papers.map(url)).size, papers.length)
  for (const paper of papers) {
    assert.ok(paper.summary.every((paragraph) => paragraph.length > 100))
    assert.ok(['arxiv.org', 'openreview.net'].includes(new URL(url(paper)).hostname))
  }
})
test('search normalises Turkish characters and punctuation', () => {
  assert.equal(normal('İçgörü'), normal('icgoru'))
  assert.equal(findPapers('a2-jepa', -1)[0].id, '2612.28528')
  assert.equal(findPapers('Bardes', 3).length, 1)
  assert.equal(findPapers('görüntü', 4).length, 1)
})
