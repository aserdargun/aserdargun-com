# TSF — Time Series Foundation Models Lab

[English](https://aserdargun.com/tsf/?lang=en) · [Türkçe](https://aserdargun.com/tsf/?lang=tr)

Are you predicting pump flow or a sensor reading? Compare three pretrained
models, a last-value baseline and the DTR twin on 400 synthetic P-101 runs.
Each scenario has one physical trajectory, repeated with 100 sensor-noise
seeds at 85% speed. Change the target to rescore the same medians.
There is no field validation, live inference or connection to equipment.

Pompanın debisini mi, sensörün okumasını mı tahmin ediyorsun? [Üç modeli
karşılaştır](https://aserdargun.com/tsf/?lang=tr&scope=models). Sensör
sapmasında 60 adımlık ortalama hatası en düşük model, sensör hedefinde
Moirai, süreç debisinde Chronos. TimesFM’in en düşük hatayı verdiği bir
örnek için [3. koşuyu aç](https://aserdargun.com/tsf/?lang=tr&scope=models&seed=3).
Tümü seçeneği iki referansı ekler. İlk deney seçeneği özgün karşılaştırmayı
korur. Her senaryoda yalnızca sensör gürültüsü değişir. Bu sentetik deney
saha performansını veya bir modelin genel üstünlüğünü göstermez.

## Run

Use Node.js 22 as pinned in `.nvmrc`. From `apps/tsf` run `npm ci`, then
`npm run dev`. For automated checks install Chromium with
`npx playwright install chromium` and run `npm run validate`.
Set `LAB_BASE_URL` to a deployed `/tsf/` URL with a trailing slash to test
the same interactions with the shared portfolio navigation.

## Experiment

- [DTR engine](https://github.com/aserdargun/aserdargun-com/tree/1ad42c862e602cbf0367fe74991099e20ec032fb/apps/dtr/src/engine)
  supplies synthetic histories (seconds 0–20), future sensor readings,
  process flows and the independent fixed-speed twin branch (seconds 21–80).
  The twin has circuit parameters and speed and starts from the first reading.
- [Amazon Chronos-Bolt Tiny](https://huggingface.co/amazon/chronos-bolt-tiny/tree/b2a474ce261ca45f27a2113e01fc731cf34f9095),
  [Google TimesFM 2.5 200M](https://huggingface.co/google/timesfm-2.5-200m-pytorch/tree/1d952420fba87f3c6dee4f240de0f1a0fbc790e3)
  and [Salesforce Moirai 2.0 R-Small](https://huggingface.co/Salesforce/moirai-2.0-R-small/tree/30f43ff08c8494f4943ae1521e9d4e94a0fbb389)
  each see only the 21 sensor readings in each history. The scenario,
  seed, speed, covariates and both future targets are excluded. Each model
  supplies 400 × 60 offline CPU medians (P50) without P-101 training.
  TimesFM uses one masked 32-step input patch. Moirai uses two 16-step
  patches and context length 21. Padding supplies no additional readings.
  Model revisions, configuration and weight digests are in
  [models.json](experiment/models.json). No weights are published.
- This educational comparison uses the research checkpoint of Moirai
  ([CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/)).
  See Liu et al. (2025), [Moirai 2.0: When less is more for time series
  forecasting](https://arxiv.org/abs/2511.11698).
- The browser pairs each median series to a trace by scenario and seed.
  Each run's MAE is the mean absolute distance to its target in m³/h.
  Average the errors across 100 seeds, giving all seeds equal weight.
  Deltas subtract the unrounded Chronos mean from the other model's mean.
  The lowest mean and the most wins can describe different methods.
  Exact ties use table order. Hiding a line has no effect on scores.
- Count a change when the lowest-error method differs between targets for
  the same seed and comparison group. At 60 steps, the counts out of 100 are

| Comparison group | Sensor bias | Resistance change | Model mismatch | Nominal |
| --- | ---: | ---: | ---: | ---: |
| [All five](https://aserdargun.com/tsf/?lang=en) | 100 | 0 | 1 | 32 |
| [Three models](https://aserdargun.com/tsf/?lang=en&scope=models&scenario=mismatch&seed=59) | 100 | 0 | 1 | 27 |
| [Original with Chronos and both baselines](https://aserdargun.com/tsf/?lang=en&scope=original&scenario=mismatch&seed=45) | 100 | 0 | 1 | 22 |

Under model mismatch the change occurs on seed 59 among the three models
and on seed 45 in the other two comparisons. Shorter horizons rescore only
the first 10 or 30 steps. The context exercise separately projects a trailing
mean using 1–21 readings. Neither control re-runs the models.

### Reproduce the scores

From this directory, use Python 3.10+ with its standard library. Work on
copies because the original experiment scripts write into the working directory.

```sh
scratch=$(mktemp -d)
cp public/p101/*.json experiment/* "$scratch/"
(cd "$scratch" && python3 score.py)
cmp "$scratch/summary.json" experiment/summary.json
(cd "$scratch" && python3 compare.py --horizon 60)
```

To regenerate traces from the corresponding DTR engine after `npm ci`:

```sh
ln -s "$(cd ../dtr/src/engine && pwd)" "$scratch/engine"
node_modules/.bin/esbuild "$scratch/traces.ts" --bundle --platform=node --outfile="$scratch/traces.cjs"
(cd "$scratch" && node traces.cjs)
cmp "$scratch/traces.json" public/p101/traces.json
```

For optional Chronos inference, place the pinned revision's `config.json` and
`model.safetensors` in the scratch directory's `model/` folder. The script
verifies both SHA-256 digests. The original environment was macOS arm64
and Python 3.12 with FP32 arithmetic. Small numerical differences are possible
with other hardware or library versions.

```sh
cd "$scratch"
python3.12 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python predict.py model
python3 score.py
```

For TimesFM and Moirai, from the scratch directory place the pinned
`config.json` and `model.safetensors` files in separate `timesfm/` and
`moirai/` folders. Use a separate Python 3.12 environment. The requirements
file pins the CPU inference environment, including its transitive dependencies.
Use `--no-deps` to avoid installing the full uni2ts training stack and
its older Torch constraint. The tested inference path uses Torch 2.10.0
for all three models. Each script checks the input and output dimensions
and compares batched predictions to individual runs.

```sh
python3.12 -m venv .models
.models/bin/python -m pip install --no-deps -r requirements-models.txt
.models/bin/python predict_models.py timesfm timesfm
.models/bin/python predict_models.py moirai moirai
for h in 10 30 60; do python3 compare.py --horizon "$h" > "results-$h.json"; done
```
