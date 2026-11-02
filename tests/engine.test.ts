import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Method } from '../src/components/Method';
import { Comparison } from '../src/components/Comparison';
import { Outcome } from '../src/components/Outcome';
import { Provenance } from '../src/components/Provenance';
import {
  FORECAST_HORIZON,
  FLOW_TOLERANCE,
  RUN_DT,
  RUN_LIMIT,
  apply,
  clearPendingApproval,
  createRun,
  decide,
  experiment,
  exportReport,
  replayFrame,
  reviseModel,
  stepRun,
  updateSettings,
} from '../src/engine/run';
import { scenarios } from '../src/engine/scenarios';
import {
  DEFAULT_PARAMETERS,
  FLOW_MAX,
  HEAD_MAX,
  SHUTOFF_RANGE,
  SPEED_RANGE,
  advance,
  equilibrium,
  numericState,
} from '../src/engine/physics';
import {
  G,
  RHO,
  headToBar,
  barToHead,
  energyKWh,
  hydraulicPowerKW,
  m3hToM3s,
} from '../src/engine/units';
import { canApply, isCurrent } from '../src/engine/approval';
import { stepTwin } from '../src/engine/twin';
import { FLOW_NOISE, MAX_OBSERVATION_AGE, PRESSURE_NOISE, sample } from '../src/engine/sensors';
import { runExperiment } from '../src/engine/experiments';
import { hypotheses } from '../src/engine/scenarios';
import { sources } from '../src/sources';
import { actionText, eventText, qualityText, reasonText } from '../src/i18n';
import type { Localized } from '../src/engine/types';
const nominal = () => createRun(scenarios[0]);
const approved = () => decide(experiment(nominal()), 'hold', 'approved');

describe('bilingual surface equivalence', () => {
  // A `Localized` value is structurally two strings, so the compiler accepts an
  // empty one. An empty label is not a compile error anywhere in the app: it
  // ships as a blank heading, caption, or event line in one language only, and
  // the Turkish/English equivalence the contract requires is what silently goes
  // missing. Walk the records that reach a reader and fail closed instead.
  const labels: [string, Localized][] = [
    ...scenarios.flatMap(
      (scenario) =>
        [
          [`scenario ${scenario.id} title`, scenario.title],
          [`scenario ${scenario.id} short`, scenario.short],
          [`scenario ${scenario.id} description`, scenario.description],
          [`scenario ${scenario.id} mechanism`, scenario.mechanism],
          [`scenario ${scenario.id} expected`, scenario.expected],
        ] as [string, Localized][],
    ),
    ...hypotheses.flatMap(
      (hypothesis) =>
        [
          [`hypothesis ${hypothesis.id} title`, hypothesis.title],
          [`hypothesis ${hypothesis.id} description`, hypothesis.description],
        ] as [string, Localized][],
    ),
    ...sources.map((source) => [`source ${source.title}`, source.use] as [string, Localized]),
    ...Object.entries(reasonText).map(([key, value]) => [`reasonText.${key}`, value]),
    ...Object.entries(actionText).map(([key, value]) => [`actionText.${key}`, value]),
    ...Object.entries(qualityText).map(([key, value]) => [`qualityText.${key}`, value]),
    ...Object.entries(eventText).map(([key, value]) => [`eventText.${key}`, value]),
  ];

  it('covers the narrative, the scenarios and the interface labels', () => {
    expect(scenarios.length).toBe(6);
    expect(sources.length).toBeGreaterThan(0);
    expect(labels.length).toBeGreaterThan(40);
  });

  it.each(labels)('%s is translated on both sides', (name, label) => {
    expect(typeof label.tr).toBe('string');
    expect(typeof label.en).toBe('string');
    expect(label.tr.trim(), `${name} has no Turkish text`).not.toBe('');
    expect(label.en.trim(), `${name} has no English text`).not.toBe('');
  });
});
describe('units and independently computed reference points', () => {
  it('converts volume/time, water head, pressure and energy', () => {
    expect(m3hToM3s(3600)).toBe(1);
    expect(headToBar(10)).toBeCloseTo(0.980665, 10);
    expect(barToHead(0.980665)).toBeCloseTo(10, 10);
    expect(energyKWh(4, 900)).toBe(1);
    expect(hydraulicPowerKW(3600, 1, 1)).toBeCloseTo(9.80665, 10);
  });
  it('matches the hand-calculated nominal operating point', () => {
    const p = nominal().plant;
    expect(p.flow).toBeCloseTo(37.5, 10);
    expect(p.head).toBeCloseTo(24.875, 10);
    expect(p.pressure).toBeCloseTo(2.4394041875, 10);
    expect(p.power).toBeCloseTo(3.529230595, 7);
  });
  it('matches the closed form transient at one time constant', () => {
    const p = DEFAULT_PARAMETERS;
    const initial = numericState(0, 0, 0.85, 0, p);
    expect(advance(initial, p, 0.85, 5).flow).toBeCloseTo(37.5 * (1 - Math.exp(-1)), 10);
  });
  it('represents check-valve closure explicitly, rejects invalid parameters', () => {
    expect(equilibrium({ ...DEFAULT_PARAMETERS, staticHead: 60 }, 0.6)).toBe(0);
    expect(() => equilibrium({ ...DEFAULT_PARAMETERS, efficiency: 0 }, 0.85)).toThrow('invalid');
    expect(() => equilibrium(DEFAULT_PARAMETERS, 1.1)).toThrow('range');
    expect(() => numericState(0, 100, 0.6, 0, DEFAULT_PARAMETERS)).toThrow('invalid');
  });
  it('produces finite equilibrium states throughout the declared speed and H0 input range', () => {
    for (let speed = 0.6; speed <= 1.05 + 1e-9; speed += 0.05) {
      for (let h = 35; h <= 60; h += 5) {
        const p = { ...DEFAULT_PARAMETERS, shutoff: h };
        const s = numericState(
          0,
          equilibrium(p, Math.min(speed, 1.05)),
          Math.min(speed, 1.05),
          0,
          p,
        );
        expect(Object.values(s).every(Number.isFinite)).toBe(true);
      }
    }
  });
});
describe('deterministic plant, sensor transport and independent twin', () => {
  it('repeats every frame for identical seed and inputs', () => {
    expect(stepRun(nominal(), 100)).toEqual(stepRun(nominal(), 100));
  });
  it('changes sensor samples with seed without changing plant truth', () => {
    const a = stepRun(createRun(scenarios[0], 1), 40),
      b = stepRun(createRun(scenarios[0], 2), 40);
    expect(a.plant).toEqual(b.plant);
    expect(a.observation).not.toEqual(b.observation);
  });
  it('playback batching cannot change physical time or outcomes', () => {
    const single = Array.from({ length: 40 }).reduce((r) => stepRun(r), nominal());
    const fast = Array.from({ length: 10 }).reduce((r) => stepRun(r, 4), nominal());
    expect(single).toEqual(fast);
  });
  it('keeps the twin blind to hidden resistance and pump changes', () => {
    const normal = stepRun(createRun(scenarios[0]), 40),
      resist = stepRun(createRun(scenarios[1]), 40),
      mismatch = stepRun(createRun(scenarios[4]), 40);
    expect(normal.twin).toEqual(resist.twin);
    expect(normal.twin).toEqual(mismatch.twin);
    expect(resist.plant.flow).toBeLessThan(normal.plant.flow - 6);
    expect(mismatch.plant.flow).toBeLessThan(normal.plant.flow - 3);
  });
  it('twin source has no simulator/scenario dependency and runtime accepts no plant', () => {
    const file = readFileSync('src/engine/twin.ts', 'utf8');
    expect(file).not.toMatch(/from ['"].*(plant|scenarios|run)['"]/);
    const run = nominal();
    const next = stepTwin(run.twin, 0.85, 1);
    run.plant.parameters.shutoff = 40;
    expect(stepTwin(run.twin, 0.85, 1)).toEqual(next);
  });
  it('bias affects only the measurement, not truth or twin', () => {
    const a = stepRun(nominal(), 20),
      b = stepRun(createRun(scenarios[2]), 20);
    expect(a.plant).toEqual(b.plant);
    expect(a.twin).toEqual(b.twin);
    expect(b.observation.flow! - a.observation.flow!).toBeCloseTo(-6);
    expect(b.observation.pressure).toEqual(a.observation.pressure);
  });
  it('missing then delayed then recovered packets retain their age and sampling time', () => {
    let r = stepRun(createRun(scenarios[3]), 12);
    expect(r.observation.flow).toBeNull();
    expect(r.observation.quality).toBe('missing');
    r = stepRun(r, 12);
    expect(r.observation.observedAt).toBe(19);
    expect(r.observation.receivedAt).toBe(24);
    expect(r.observation.age).toBe(5);
    r = stepRun(r, 12);
    expect(r.observation.quality).toBe('fresh');
    expect(r.observation.age).toBe(0);
  });
  it('sensor noise stays within the documented amplitude', () => {
    for (let i = 0; i < 100; i++) {
      const p = { ...nominal().plant, t: i };
      const s = sample(p, 'nominal', 44);
      expect(Math.abs(s.flow! - p.flow)).toBeLessThanOrEqual(0.18);
      expect(Math.abs(s.pressure! - p.pressure)).toBeLessThanOrEqual(0.006);
    }
  });
});
describe('isolated what-if branches and transparent constraints', () => {
  it('does not mutate source run and uses equal starts, models, horizon and measurement', () => {
    const r = stepRun(nominal(), 15),
      before = structuredClone(r),
      next = experiment(r);
    expect(r).toEqual(before);
    expect(next.plant).toEqual(r.plant);
    expect(next.twin).toEqual(r.twin);
    const e = next.activeRecommendation!;
    expect(e.branches).toHaveLength(3);
    for (const b of e.branches) {
      expect(b.initial).toEqual(e.context.twin);
      expect(b.model).toEqual(e.context.twin.model);
      expect(b.points).toHaveLength(60);
      expect(b.points[0].t).toBe(16);
      expect(b.points.at(-1)!.t).toBe(75);
    }
  });
  it('provides reproducible branch data from a public snapshot', () => {
    const r = experiment(nominal()).activeRecommendation!;
    expect(runExperiment(r.context, r.id)).toEqual(r);
  });
  it('does not use future hidden disturbances in its forecasts', () => {
    const n = experiment(createRun(scenarios[0])).activeRecommendation!,
      d = experiment(createRun(scenarios[1])).activeRecommendation!;
    expect(n.branches.map((b) => b.points)).toEqual(d.branches.map((b) => b.points));
  });
  it('abstains on stale or missing data', () => {
    for (const n of [12, 24]) {
      const r = experiment(stepRun(createRun(scenarios[3]), n)).activeRecommendation!;
      expect(r.preferred).toBeNull();
      expect(r.branches.every((b) => b.result.reasons.includes('stale'))).toBe(true);
    }
  });
  it('conflicting constraints and invalid upper speed produce no candidate', () => {
    const r = experiment(createRun(scenarios[5]));
    expect(r.activeRecommendation!.preferred).toBeNull();
    const higher = r.activeRecommendation!.branches[2];
    expect(higher.result.reasons).toContain('range');
    expect(higher.result.energy).toBeNull();
    expect(() => decide(r, 'higher', 'approved')).toThrow();
  });
  it('recommends the lowest-energy feasible candidate and breaks ties on the smallest change', () => {
    // The selection policy is stated in the method page, in the comparison
    // banner the reader sees, in the engine comment and in the exported
    // `assumptions` — and nothing asserts it. In every scenario the suite
    // touches exactly one candidate survives the constraint gate, so the order
    // the policy sorts by cannot change any assertion: the rule could be
    // inverted and the whole file would stay green. Reach a target where two
    // candidates are feasible, where the order decides, and pin it there.
    const rec = experiment(updateSettings(nominal(), { target: 34 })).activeRecommendation!;
    const feasible = rec.branches.filter((b) => b.result.feasible);
    expect(feasible.length).toBeGreaterThan(1);

    const best = [...feasible].sort(
      (a, b) =>
        a.result.energy! - b.result.energy! ||
        Math.abs(a.result.change) - Math.abs(b.result.change),
    )[0];
    expect(rec.preferred).toBe(best.action.id);
    // The lowest-energy candidate is not the one with the smallest intervention:
    // holding speed costs more energy, so ordering by change first would pick it.
    expect(rec.preferred).not.toBe(
      [...feasible].sort((a, b) => Math.abs(a.result.change) - Math.abs(b.result.change))[0].action
        .id,
    );
    expect(rec.assumptions).toContain('energy-first-among-feasible');
  });
  it('new model is a separate version, previous experiments remain unchanged', () => {
    const r = experiment(nominal()),
      old = structuredClone(r.experiments[0]);
    const revised = reviseModel(r, 42);
    expect(revised.twin.model.id).toBe('v1.1');
    expect(revised.plant).toEqual(r.plant);
    expect(revised.experiments[0]).toEqual(old);
    expect(isCurrent(revised, old)).toBe(false);
  });
});
describe('approval scope, audit, outcomes, replay and export', () => {
  it('approval alone cannot change plant speed; apply requires matching candidate', () => {
    const r = approved();
    expect(canApply(r, r.approval!)).toBe(true);
    expect(r.plant.speed).toBe(0.85);
    expect(canApply(r, { ...r.approval!, speed: 1 })).toBe(false);
    expect(canApply(r, { ...r.approval!, asset: 'P-999' as 'P-101' })).toBe(false);
    expect(canApply(r, { ...r.approval!, runId: 'other' })).toBe(false);
  });
  it.each(['step', 'target', 'pressure', 'model', 'experiment'])(
    '%s invalidates an old approval',
    (kind) => {
      const r = approved();
      const next =
        kind === 'step'
          ? stepRun(r)
          : kind === 'target'
            ? updateSettings(r, { target: 43 })
            : kind === 'pressure'
              ? updateSettings(r, { pressureLimit: 3 })
              : kind === 'model'
                ? reviseModel(r, 42)
                : experiment(r);
      expect(canApply(next, r.approval!)).toBe(false);
      expect(() => apply(next)).toThrow();
    },
  );
  it('reject leaves plant unchanged and ends the recommendation', () => {
    const r = experiment(nominal()),
      rejected = decide(r, 'hold', 'rejected');
    expect(rejected.plant).toEqual(r.plant);
    expect(rejected.activeRecommendation).toBeNull();
    expect(rejected.approvals.at(-1)!.disposition).toBe('rejected');
    expect(() => apply(rejected)).toThrow();
  });
  it('does not mutate historical approve events when an approval is consumed', () => {
    const r = approved(),
      result = apply(r);
    const event = result.events.find((e) => e.type === 'approve')!;
    expect((event.data.approval as { status: string }).status).toBe('pending');
    expect(result.approval!.status).toBe('applied');
    expect(() => apply(result)).toThrow();
  });
  it('compares predicted and actual at exactly matching post-apply timestamps', () => {
    const r = stepRun(apply(approved()), 60),
      o = r.outcomes[0];
    expect(o.completed).toBe(true);
    expect(o.actual.map((p) => p.t)).toEqual(o.predicted.map((p) => p.t));
    expect(o.actual[0].t).toBe(o.start + 1);
    expect(o.actual.at(-1)!.t).toBe(o.end);
    expect(Math.abs(o.actual.at(-1)!.flow - o.predicted.at(-1)!.flow)).toBeLessThan(0.001);
  });
  it('a predicted feasible improvement can fail on the disturbed plant', () => {
    const start = experiment(stepRun(createRun(scenarios[1]), 20));
    expect(start.activeRecommendation!.preferred).toBe('higher');
    const final = stepRun(apply(decide(start, 'higher', 'approved')), 60),
      o = final.outcomes[0];
    expect(o.predicted.at(-1)!.flow).toBeGreaterThan(42);
    expect(o.actual.at(-1)!.flow).toBeLessThan(35);
  });
  it('reset starts a new isolated run; history replay has no side effects', () => {
    const r = stepRun(apply(approved()), 20),
      before = structuredClone(r);
    const f = replayFrame(r, 10);
    f.plant.speed = 1;
    expect(r).toEqual(before);
    const reset = createRun(scenarios[0], 2026, 'run-2');
    expect(reset.plant.t).toBe(0);
    expect(reset.approvals).toHaveLength(0);
    expect(canApply(reset, r.approval!)).toBe(false);
  });
  it('JSON report roundtrips all parameters, seed, versions, approvals and results', () => {
    const r = stepRun(apply(approved()), 60),
      report = JSON.parse(JSON.stringify(exportReport(r)));
    expect(report.schemaVersion).toBe('dtr.experiment/1.0');
    expect(report.synthetic).toBe(true);
    expect(report.run).toEqual(r);
    expect(report.units.energy).toContain('kWh');
    expect(report.run.frames[0].plant.parameters).toEqual(DEFAULT_PARAMETERS);
  });
  it('run cap preserves fixed dt and rejects an incomplete forecast horizon', () => {
    const r = stepRun(nominal(), 650);
    expect(r.plant.t).toBe(600);
    expect(() => experiment(r)).toThrow('horizon');
  });
});

describe('final decision and model consistency', () => {
  it('changing candidate selection invalidates pending approval without destroying branch evidence', () => {
    const run = approved();
    const changed = clearPendingApproval(run);
    expect(changed.approval!.status).toBe('invalidated');
    expect(canApply(changed, changed.approval!)).toBe(false);
    expect(changed.activeRecommendation).toEqual(run.activeRecommendation);
    expect(changed.events.at(-1)!.type).toBe('invalidate');
  });
  it('a revised model immediately recomputes pressure/power without changing flow or plant', () => {
    const run = nominal();
    const revised = reviseModel(run, 42);
    expect(revised.twin.flow).toBe(run.twin.flow);
    expect(revised.twin.head).toBeCloseTo(42 * 0.85 ** 2 - 0.008 * run.twin.flow ** 2, 10);
    expect(revised.twin.pressure).not.toBe(run.twin.pressure);
    expect(revised.plant).toEqual(run.plant);
  });
});

describe('the published method page documents the model that actually runs', () => {
  const p = DEFAULT_PARAMETERS,
    speedRange = SPEED_RANGE.map((v) => v * 100).join('–'),
    shutoffRange = SHUTOFF_RANGE.join('–');
  const page = (lang: 'tr' | 'en') => renderToStaticMarkup(createElement(Method, { lang }));
  // The engine is pinned by the tests above; this pins the prose to the engine.
  // Re-hardcoding a number in the method page fails here even though every other
  // check would still pass, so the page cannot describe a different model.
  it.each(['tr', 'en'] as const)('states the nominal parameters in %s', (lang) => {
    const text = page(lang);
    expect(text).toContain(`${RHO} kg/m³`);
    expect(text).toContain(`g = ${G} m/s²`);
    expect(text).toContain(`H₀ = ${p.shutoff} m`);
    expect(text).toContain(`a = ${p.pumpCurve}`);
    expect(text).toContain(`R = ${p.resistance} m/(m³/h)²`);
    expect(text).toContain(`Hstatic = ${p.staticHead} m`);
    expect(text).toContain(`η = ${p.efficiency}`);
    expect(text).toContain(`τ = ${p.tau} s`);
  });
  it.each(['tr', 'en'] as const)('states the range, step and horizon it enforces in %s', (lang) => {
    const text = page(lang);
    expect(text).toContain(speedRange);
    expect(text).toContain(`0–${FLOW_MAX} m³/h`);
    expect(text).toContain(`0–${HEAD_MAX} m`);
    expect(text).toContain(shutoffRange);
    expect(text).toContain(`Δt = ${RUN_DT} s`);
    expect(text).toContain(`${RUN_LIMIT} s`);
    expect(text).toContain(`${FORECAST_HORIZON} s`);
  });
  it.each(['tr', 'en'] as const)('states the sensor noise and staleness limit in %s', (lang) => {
    const text = page(lang);
    expect(text).toContain(`±${FLOW_NOISE} m³/h`);
    expect(text).toContain(`±${PRESSURE_NOISE} bar`);
    expect(text).toContain(`${MAX_OBSERVATION_AGE} s`);
  });
  it('keeps the displayed tolerance and horizon in step with the exported limits', () => {
    expect(nominal().tolerance).toBe(FLOW_TOLERANCE);
    expect(nominal().dt).toBe(RUN_DT);
    expect(experiment(nominal()).activeRecommendation!.context.horizon).toBe(FORECAST_HORIZON);
    expect(() => experiment(stepRun(nominal(), RUN_LIMIT - FORECAST_HORIZON + 1))).toThrow(
      'horizon',
    );
  });
  it('agrees with the declared speed range rather than a copied one', () => {
    expect(() => equilibrium(DEFAULT_PARAMETERS, SPEED_RANGE[0])).not.toThrow();
    expect(() => equilibrium(DEFAULT_PARAMETERS, SPEED_RANGE[1])).not.toThrow();
    expect(() => equilibrium(DEFAULT_PARAMETERS, SPEED_RANGE[1] + 0.01)).toThrow('range');
    expect(() => equilibrium(DEFAULT_PARAMETERS, SPEED_RANGE[0] - 0.01)).toThrow('range');
  });
});
describe('the reader-facing panels state the numbers the engine actually used', () => {
  // The method page above is pinned to the engine. The panels a reader meets
  // after an experiment were not: they carried copied literals for the
  // forecast horizon, the flow tolerance and the observation age limit, and
  // the exported record carried a copied tolerance as well. Re-hardcoding a
  // number in a panel failed nowhere, so the interface could describe a
  // different model than the one that produced the numbers on screen.
  const rec = experiment(nominal()).activeRecommendation!;
  const applied = apply(approved());
  const comparison = (lang: 'tr' | 'en') =>
    renderToStaticMarkup(
      createElement(Comparison, {
        recommendation: rec,
        selected: 'hold',
        onSelect: () => {},
        lang,
        stale: false,
      }),
    );
  const provenance = (lang: 'tr' | 'en') =>
    renderToStaticMarkup(createElement(Provenance, { recommendation: rec, lang }));
  const outcome = (lang: 'tr' | 'en') =>
    renderToStaticMarkup(createElement(Outcome, { run: applied, lang, finish: () => {} }));

  it.each(['tr', 'en'] as const)('states the forecast horizon the engine ran in %s', (lang) => {
    const text = comparison(lang);
    expect(text).toContain(`<b>${FORECAST_HORIZON} s</b>`);
    expect(text).toContain(`kWh / ${FORECAST_HORIZON} s`);
  });
  it.each(['tr', 'en'] as const)(
    'states the tolerance the selection policy applies in %s',
    (lang) => {
      // Anchored on the rule sentence of the recommendation summary: the
      // tolerance also appears in the evidence panel, so a bare number match
      // would be satisfied by the wrong copy.
      expect(comparison(lang)).toContain(
        lang === 'tr' ? `Önce debi ±${FLOW_TOLERANCE} m³/h` : `First flow ±${FLOW_TOLERANCE} m³/h`,
      );
    },
  );
  it.each(['tr', 'en'] as const)(
    'states the horizon and staleness limit of the recommendation in %s',
    (lang) => {
      const text = provenance(lang);
      expect(text).toContain(
        lang === 'tr'
          ? `Parametreler ve aday hızı ${rec.context.horizon} s boyunca sabit.`
          : `Parameters and candidate speed stay fixed for ${rec.context.horizon} s.`,
      );
      expect(text).toContain(`≤${MAX_OBSERVATION_AGE} s`);
    },
  );
  it.each(['tr', 'en'] as const)('states the outcome window the run covered in %s', (lang) => {
    const text = outcome(lang);
    expect(text).toContain(`/${rec.context.horizon} s`);
    expect(text).toContain(
      lang === 'tr'
        ? `${rec.context.horizon} saniyelik sonucu hesapla`
        : `Compute the ${rec.context.horizon}-second outcome`,
    );
  });
  it('exports the tolerance the constraint gate applied', () => {
    expect(rec.context.tolerance).toBe(FLOW_TOLERANCE);
    expect(rec.assumptions).toContain(`end-flow-tolerance-${rec.context.tolerance}`);
  });
});
// docs/MODEL.md is the repository's numerical model contract: the coefficients,
// step, horizon, ranges and sensor limits a reader trusts before touching the
// code. It repeats the same engine constants as the method page, but nothing
// pinned it, so it could drift while every other check stayed green. Each
// expectation below is built from the constant it documents, so editing an
// engine value without updating this file fails here instead of publishing a
// model that the run does not implement.
describe('the published numerical model document agrees with the running engine', () => {
  const p = DEFAULT_PARAMETERS,
    nominalSpeed = scenarios[0].initialSpeed,
    doc = readFileSync(new URL('../docs/MODEL.md', import.meta.url), 'utf8');
  it('states the nominal coefficient table', () => {
    const rows: [string, string, string][] = [
      ['H₀', `${p.shutoff}`, 'm'],
      ['a', `${p.pumpCurve}`, String.raw`m/(m³/h)²`],
      ['R', `${p.resistance}`, String.raw`m/(m³/h)²`],
      ['Hstatic', `${p.staticHead}`, 'm'],
      ['η', `${p.efficiency}`, 'dimensionless'],
      ['τ', `${p.tau}`, 's'],
      ['ρ', `${RHO}`, 'kg/m³'],
      ['g', `${G}`, 'm/s²'],
    ];
    for (const [symbol, value, unit] of rows) {
      const escaped = unit.replace(/[.*+?^${}()|[\]\\/]/g, String.raw`\$&`);
      expect(doc).toMatch(
        new RegExp(String.raw`^\|\s*${symbol}\s*\|.*\|\s*${value}\s*\|\s*${escaped}\s*\|`, 'm'),
        `MODEL.md row ${symbol} does not state ${value} ${unit}`,
      );
    }
  });
  it('states the nominal operating point the equilibrium actually produces', () => {
    // The document publishes the operating point at the precision the scenario
    // narrative uses, so the comparison is made at that precision too.
    const displayed = equilibrium(p, nominalSpeed).toFixed(1);
    const escaped = displayed.replace('.', String.raw`\.`);
    expect(doc).toMatch(
      new RegExp(String.raw`^\|\s*Q\s*\|.*\|\s*${escaped}\s+at s=${nominalSpeed}\s*\|`, 'm'),
    );
  });
  it('states the step, run limit and forecast horizon it enforces', () => {
    expect(doc).toContain(`Δt = ${RUN_DT} s`);
    expect(doc).toContain(`${RUN_LIMIT} s koşu sınırı`);
    expect(doc).toContain(`${FORECAST_HORIZON} s tahmin ufku`);
  });
  it('states the input ranges it validates', () => {
    expect(doc).toContain(`Hız %${SPEED_RANGE.map((v) => v * 100).join('–')}`);
    expect(doc).toContain(`Q 0–${FLOW_MAX} m³/h`);
    expect(doc).toContain(`H 0–${HEAD_MAX} m`);
    expect(doc).toContain(`H₀ hipotezi ${SHUTOFF_RANGE.join('–')} m`);
  });
  it('states the sensor amplitudes and the staleness limit', () => {
    expect(doc).toContain(`±${FLOW_NOISE} m³/h`);
    expect(doc).toContain(`±${PRESSURE_NOISE} bar`);
    expect(doc).toContain(`Yaş >${MAX_OBSERVATION_AGE} s`);
  });
  it('states the tolerance the constraint gate applies', () => {
    expect(doc).toContain(`hedef ±${FLOW_TOLERANCE} m³/h`);
  });
});
