# DLM — Difüzyon Dil Modelleri Laboratuvarı / Diffusion Language Models Lab

[Türkçe](https://aserdargun.com/dlm/?lang=tr) · [English](https://aserdargun.com/dlm/?lang=en)

Bir dil modeli cümleyi aynı anda birçok noktadan oluştursaydı ne değişirdi?
Sentetik vardiya notundaki iki alanı doldur. İlk difüzyon çiftini tahmin et.
Yeniden maskeleme için birimi, kodu veya kapalı seçeneğini dene.
Notun saati gizliyken bir çiftin tutarlı olması hangi kaydın kastedildiğini kanıtlamaz.

What if a language model could build a sentence in several places at once?
Predict the first diffusion pair. Remask the unit, remask the code or leave the
first pair alone. Hide the time to see why consistency cannot identify a record.

## Scope and reproducibility

The task is conditional two-slot completion. Each entire code and unit is one
token. The table and the fixed number 42 are public context for both methods.
The optional timestamp is the only record selector. No answer suffix enters
autoregressive scoring. Each diffusion pass scores all masks against one snapshot,
keeps the top token per selected slot and defers any remaining slot. Either slot
can win with a budget of one. A separate row check can clear one token once.

The scoring weights in [experiment.ts](src/experiment.ts) intentionally favor
different rows. A candidate's share of the points for a slot is an illustrative
confidence score. A generation step counts one scoring pass. Clearing a token is
a separate playback frame. Conflicts are the minimum edits to filled slots needed
to fit any one eligible record. The experiment uses no plant data, model, key,
inference service, training or speed measurements. Language changes preserve the
session in memory. Reset clears playback and prediction, retaining the controls.

[MDLM](https://arxiv.org/abs/2406.07524), [LLaDA](https://arxiv.org/abs/2502.09992)
and [CAPDEC](https://arxiv.org/abs/2612.08309) inform the lesson.
The simulator uses its own deterministic rules.

## Development

Use Node from .nvmrc in this directory.

```sh
npm ci
npm run dev
# http://127.0.0.1:8129/dlm/?lang=tr
npx playwright install chromium
npm run validate
```

The portfolio build mounts shared navigation on the /dlm/ export. Run
`LAB_BASE_URL=https://aserdargun.com/dlm/ npm run test:e2e` to check a deployed
copy. Source revisions and both hosts follow the root portfolio workflow.
