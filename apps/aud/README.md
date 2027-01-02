# AUD — Audio Intelligence Lab

[English](https://aserdargun.com/aud/?lang=en) · [Türkçe](https://aserdargun.com/aud/?lang=tr)

Listen to a fictional report about pump P-101. Compare the words with the
recorded speech recognition results, then check the machine independently.
The error table lets you open each misclassified signal in the player.

P-101 vardiyasında önce operatörü, sonra pompayı dinle. Hata testinde
**Yeni ses** seçiliyken **5. denemeyi** aç. Havalı aletin sesine rağmen
titreşim değişmiyor. Pompada A ve B için aynı ortamı seçince farkı dinle.
Darbeleri ekleyip karşılaştır.

## Running and testing

Use Node 22 from the local version file. From this directory run
`npm ci`, then `npm run dev`. Use `npx playwright install chromium` once
and `npm run validate` for unit tests, type checking, build and browser tests.
For an integrated release, run
`LAB_PORTAL=1 LAB_BASE_URL=https://aserdargun.com/aud/ npm run test:e2e`.
The portal browser tests also follow both home views, search and the home link.
Only the site export adds the shared navigation. Audio starts on a user action.
There is no microphone, external inference service, tracking or plant connection.

## Speech provenance

The ten mono 16 kHz PCM fixtures in public/audio are original synthetic speech.
[Supertonic 3](https://huggingface.co/Supertone/supertonic-3/tree/3cadd1ee6394adea1bd021217a0e650ede09a323)
ran locally via supertonic 1.3.1. M2 reads the report, F2 asks for confirmation.
Both languages use 12 steps, speed 1.03, seeds 101–104. Numbers were spelled out.
The two noisy reports use the same dry speech plus an original Sound ventilation
and air-release ambience. Each mix scales the noise RMS to 10^(4/20) times
speech RMS, then adjusts the overall level. RMS is over the whole trimmed clip.
The room under the voice is independent of the machine experiment.

[Whisper Small](https://arxiv.org/abs/2212.04356) was run on exactly the four
report WAVs, with a declared language and no initial prompt. To inspect or
repeat the offline experiment in a Python 3.12 environment with
`faster-whisper==1.2.1 ctranslate2==4.9.5 soundfile==0.14.0`, run
`python experiment/transcribe.py`. It fetches the pinned converted weights on
first use. Compare the printed hashes and text with src/transcripts.json.
Numerics and decoding can vary across hardware. The web app reads those stored
results. The three faulty handover lines, choice of agent reply, delay and
interruption are scripted separately. No general STT benchmark is implied.

## Signal experiment

The synthetic generator uses no P-101 field data or previous time series.
The shaft is at 25 Hz. Pulses every 0.32 s excite both channels. Room noise
affects only the sound. Each example lasts 3.2 s at 8 kHz. The player can
subtract a phase-aligned steady reference. With a matched room the residual
contains only the pulse contribution. This assumes exact synthetic alignment.

The plot uses a 256-point Hann FFT with a 64-sample hop. The detector
independently evaluates a single DFT bin per channel in 40 ms rectangular
frames, averaging the largest ten magnitudes. It fits channel means and
population standard deviations on 32 steady examples (seeds 1–32, quiet or fan).
It thresholds standardized sound (875 Hz), vibration (200 Hz) or their mean.
The test uses disjoint seeds 101–124, each with and without mechanical pulses,
paired again with unfamiliar air-tool noise. The threshold is adjustable.
Blind shifts draw separate seeds 201–300. These illustrative signals and errors
give no diagnosis, field validation or equipment authority.

The six links in src/notes.tsx document speech, voice agents, Audio-JEPA and the
2026 DCASE noise task. The browser uses a statistical detector. It neither
runs Audio-JEPA nor reproduces a DCASE benchmark.
