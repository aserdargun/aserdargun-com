# TSF — Time Series Foundation Models Lab

[English](https://aserdargun.com/tsf/?lang=en) · [Türkçe](https://aserdargun.com/tsf/?lang=tr)

Are you predicting pump flow or a sensor reading? Compare three forecasts on
400 synthetic P-101 runs. The same forecasts are scored twice. The simulated
process is an answer key unavailable to Chronos. Each scenario has one
physical trajectory, repeated with 100 sensor-noise seeds at 85% speed.
These runs cannot establish field performance or diagnose a real pump.

Pompanın debisini mi, sensörün okumasını mı tahmin ediyorsun? Aynı tahminleri
iki hedefe göre puanla. Model uyumsuzluğunda [45. koşuyu](https://aserdargun.com/tsf/?lang=tr&scenario=mismatch&seed=45)
aç ve hedefi değiştir. Her senaryoda fiziksel seyir aynı kalır, yalnızca
sensör gürültüsü değişir. Saha verisi, canlı çıkarım ve cihaz kontrolü yoktur.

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
- [Amazon Chronos-Bolt Tiny](https://huggingface.co/amazon/chronos-bolt-tiny)
  uses only the 21 past readings. [Pinned revision](https://huggingface.co/amazon/chronos-bolt-tiny/tree/b2a474ce261ca45f27a2113e01fc731cf34f9095).
  Stored forecasts are per-step medians from offline CPU inference, with no
  training on this circuit. Model weights are excluded.
- The browser pairs runs by scenario and seed, repeats the last reading as
  the baseline and recomputes errors from both raw JSON files. Each run's
  MAE is the mean absolute distance from its target in m³/h. Each scenario
  mean gives all seeds equal weight. Count a change when the lowest-error
  method differs between targets for that seed. Ties follow table order.
- The 60-step benchmark has 100 changes under sensor bias, 0 under higher
  resistance, 1 under pump model mismatch and 22 under nominal conditions.
  Shorter horizons score the first 10 or 30 stored steps. The separate
  context exercise projects a trailing mean using 1–21 measurements.
  Neither control re-runs the model.

### Reproduce the scores

From this directory, use Python 3.10+ with its standard library. Work on
copies because the original experiment scripts write into the working directory.

```sh
scratch=$(mktemp -d)
cp public/p101/*.json experiment/{score.py,predict.py,traces.ts,requirements.txt} "$scratch/"
(cd "$scratch" && python3 score.py)
cmp "$scratch/summary.json" experiment/summary.json
```

To regenerate traces from the corresponding DTR engine after `npm ci`:

```sh
ln -s "$(cd ../dtr/src/engine && pwd)" "$scratch/engine"
node_modules/.bin/esbuild "$scratch/traces.ts" --bundle --platform=node --outfile="$scratch/traces.cjs"
(cd "$scratch" && node traces.cjs)
cmp "$scratch/traces.json" public/p101/traces.json
```

For optional offline inference, place the pinned revision's `config.json` and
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
