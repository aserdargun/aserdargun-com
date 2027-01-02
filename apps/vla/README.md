# VLA — Görme, Dil ve Eylem Laboratuvarı / Vision-Language-Action Lab

[Türkçe](https://aserdargun.com/vla/?lang=tr) · [English](https://aserdargun.com/vla/?lang=en)

Bir robot gördüğünü, söyleneni ve yapabileceği hareketleri nasıl birleştirir?
P-101’in çıkış manometresini bul. Ön etiketleri gizle, iki yaklaşımı aynı
görüntüyle oynat, sonra göstergelerin yerlerini değiştir. İbreyi doğru okuyan
bir robot yanlış hattı seçebilir. Eksik talimatta robot soru sorar. İki açıda
da etiket yoksa gözlem isteyen yaklaşım durur.

How does a robot connect what it sees, what you ask and what it can do?
Find the discharge gauge on P-101. Hide the front labels, compare two
decisions on the same observation and swap the instruments. You can click
either dial, record your own reading, stop, undo an action or retry.
Changing the interface language preserves the running experiment.

## What the scores mean

- The task is one of three bilingual presets. A missing line requires an explicit
  clarification. Both comparison runs use the same initial frame and reply.
- The simulator projects the selected camera, visible plates and, on close-up,
  the measured needle angle into the action log. The decision module reads
  only that log. It has no scene or scoring imports. A and B are rack positions.
- The two rules follow a unique matching label. Without one the immediate
  rule guesses A. The other requests the untried camera and can abstain.
  A guess stays labelled even if it happens to be correct.
- Verification compares the chosen instrument to the task and the recorded
  pressure to that instrument separately. Each division is 0.1 bar. An
  unnecessary stop means that observed labels already resolved the target.
  Camera changes and zooms are counted from the log. A missing measurement
  remains unscored. No population accuracy estimate is implied by a single run.
- The views, instruments, readings and action rules are synthetic. This is a
  teaching simulation without trained VLA inference, a free-form parser,
  machine commands, field measurements, hardware connectivity or server state.

## Development

Use the repository's Node.js 22 environment. In this directory run
`npm ci`, `npx playwright install chromium` and `npm run validate`.
Run `npm run dev` for the standalone lab at
[localhost](http://127.0.0.1:8063/vla/). For the composed portal, use
`LAB_BASE_URL=http://127.0.0.1:4191/vla/ npm run test:e2e`.
The browser suite also supports the deployed URL via LAB_BASE_URL.

The two views use the existing [PDT pump master](../pdt/source/p101_master.blend)
with a separate instrument rack. To regenerate the WebP views and projected
dial coordinates together, run `blender -b --factory-startup -P scripts/render.py`
in this directory with Blender 5.1. The script leaves the PDT file untouched.
The browser draws the scale, needles, translated tags and selection from
the current observation over these views. Blender is only needed to rebuild
the illustration.
