# DGM Lab · Darwin Gödel Machine

[Türkçe](https://aserdargun.com/dgm/?lang=tr) · [English](https://aserdargun.com/dgm/?lang=en)

Bir kodlama ajanı kendi araçlarını geliştirebilir mi? [Labirentte](https://aserdargun.com/dgm/?lang=tr#maze)
C ve E’yi karşılaştır. [Sürüm ağacında](https://aserdargun.com/dgm/?lang=tr#archive) C’ye geri dönüş,
ardından E’ye pusula ekle. Düzenleyiciyi kaldırarak puan ve arşive kabul arasındaki farkı sına.
[Seçimde](https://aserdargun.com/dgm/?lang=tr#selection) 16, 11 ve 1 numaralı denemeleri karşılaştır.

The bilingual lesson uses [lab-ui](../../packages/lab-ui/) and the JEPA stylesheet.
The [paper by Zhang et al.](https://arxiv.org/abs/2505.22954) describes coding agents
editing their own source. The lesson models the selection process in a bounded
setting. Six fixed rover policies run on six hand-authored grids. The browser
does not edit or execute proposed source code, call a model or reproduce benchmark scores.

- The [maze](src/maze.tsx) draws the actual path from the solver. Returning along
  a recorded path spends moves. Each grid allows 28 moves including the final step.
- The [tree](src/archive.tsx) begins with A and its children B and C. Each
  candidate changes one navigation tool. The editor switch simulates a separate
  eligibility check. Only the first occurrence of a working version adds a branch.
- The [comparison](src/selection.tsx) starts fresh from A. Both methods get the
  same paired random numbers per round and up to eight trials, including repeats.
  Greedy selection breaks ties in favour of the most recently added leader.
  Archive sampling implements the weights in [Appendix C.2](https://arxiv.org/html/2505.22954v3)
  with one parent per trial. Both choose uniformly among adjacent valid tool sets.
  A perfect result stops that run. The 100-run comparison uses seeds 1 through 100
  on the same six tasks. It measures final scores, with ties retained.

Run these commands in this directory with the Node version in .nvmrc.

```sh
npm ci
npx playwright install chromium
npm run validate
npm run dev
```

To test the published lesson, run
`LAB_BASE_URL=https://aserdargun.com/dgm/ npm run test:e2e`.
The maze test switches languages on move six using the visible control in each build.

The [model tests](tests/model.test.mjs) cover legal moves, admission, sampling and
paired runs. [Browser checks](tests/lesson.spec.ts) include narrow screens,
language changes, route replay, the archive, the comparison and the reading list.
The cover was generated for this lesson. [Third-party notices](public/licenses.txt).
