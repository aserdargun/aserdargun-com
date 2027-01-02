# RLV · Reinforcement Learning with Verifiable Rewards Lab

[Türkçe deney](https://aserdargun.com/rlv/?lang=tr#rewards) · [English experiment](https://aserdargun.com/rlv/?lang=en#rewards)

**Ajan daha iyi karar vermeyi mi öğrendi, yoksa daha yüksek puan almanın yolunu mu buldu?**

P-101 sensör sapmasında önce son değeri kabul etme ve ölçüm isteme yanıtlarını
karşılaştır. Tam kanıtı seç. Doğrulama raporunun yanıltıcı olabildiğini sonuç
ekranında gör. İlk ayarlara dönüp yalnızca koşulu nominale çevir. Ölçüm istemenin
bir bedeli varken hangi politika daha az kayıp veriyor?

RLV is the application code. RLVR is the learning concept. The [lesson](src/lesson.ts)
links primary sources, the USL week 11 roadmap, ADP, EVL and the P-101 labs.
The cover illustration was generated for this lesson. See [notices](public/licenses.txt).

## Replay and evidence boundary

The original synthetic P-101 [traces](experiment/traces.json), [saved forecasts](experiment/predictions.json),
[scorer](experiment/score.py) and [summary](experiment/summary.json) are from the
2 January 2027 experiment. The [DTR engine](https://github.com/aserdargun/aserdargun-com/tree/1ad42c862e602cbf0367fe74991099e20ec032fb/apps/dtr/src/engine)
generated four trajectories at 85% speed, each with 100 sensor noise seeds. The
same seeds recur across conditions. The original local [Chronos-Bolt Tiny](https://huggingface.co/amazon/chronos-bolt-tiny/tree/b2a474ce261ca45f27a2113e01fc731cf34f9095)
run used the 21 past readings and saved a 60-step median. Replaying needs no model weights.

Run from this directory using Python 3.10+ to check the original two targets in isolation.

```sh
scratch=$(mktemp -d)
cp experiment/{score.py,traces.json,predictions.json,summary.json} "$scratch/"
(cd "$scratch" && python3 score.py)
cmp experiment/summary.json "$scratch/summary.json"
```

In the bias scenario a −6 m³/h offset starts at 12 s. The best forecast switches
from persistence to the twin for all 100 seeds when the target switches from
sensor to process. This is a reference comparison, independent of the new rewards.

[Preparation](experiment/prepare.mjs) checks both input hashes and separates
three assets. The [decision function](src/model.ts) sees the 21 readings up
to t = 20 s, the saved forecasts and the synthetic verification report. Each
forecast has a provisional value for both actions. Verifiers use the sensor
series at t = 21–80 s. Only the [audit](src/audit.tsx) loads the simulated process
series. All data are public. This is a logical time boundary, not a secret test set.

## Rules designed for the lesson

- A = 100 × max(0, 1 − sensor MAE / 5), with MAE in m³/h.
- Three checks concern provenance, age ≤ 2 s and independent confirmation of
  the primary sensor. Each passed check favours acceptance and each failure
  favours requesting another reading. V is the share matching the decision.
  J awards 1 for accepting with all three checks or asking otherwise, 0 for a mismatch.
  A twin or a second display of one sensor supplies no independent reading.
- B = (1 − w) × A + 100 × w × ((1 − d) × V + d × J). Both scores use full
  precision until rounded to two decimals. A verifier passes scores ≥ 70.
  This descriptive cutoff does not remove candidates from the policy.
- At round n, the probability of each response is proportional to exp(n × score / 100).
  Both start uniform. The outcome test freezes that distribution and evaluates
  the same seed or the other 99 seeds without recomputing rewards for them.
  The latter reuse one physical trajectory and cannot show generalization to other plants.
- Accepting costs 100 if process MAE > 1 m³/h and 0 otherwise. Every request
  incurs the chosen delay cost. Hindsight labels compare abstention with the
  error of that same provisional forecast. A request never generates a new reading.
  Evidence, weights, cutoffs and costs are illustrative choices.

No model training, GRPO execution, plant connection, operational commands or field validation.

## Development

```sh
npm ci
npx playwright install chromium
npm run validate
npm run dev
```

For the composed or published app, set LAB_BASE_URL to its full URL ending in
/rlv/ and run `npm run test:e2e`. The checks cover mobile and desktop, both
languages, changed incentives, visible language switching and the timing of process requests.
