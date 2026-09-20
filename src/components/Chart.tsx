import { useId } from 'react';
import type { Frame } from '../engine/types';
import type { Language } from '../i18n';
import { text as tx } from '../i18n';
export function Chart({
  frames,
  lang,
  truth,
}: {
  frames: Frame[];
  lang: Language;
  truth: boolean;
}) {
  const title = useId(),
    desc = useId();
  const end = Math.max(60, frames.at(-1)?.t ?? 0),
    start = Math.max(0, end - 120);
  const shown = frames.filter((f) => f.t >= start);
  const x = (t: number) => 44 + ((t - start) / (end - start)) * 326;
  const y = (q: number) => 194 - (q / 65) * 156;
  const line = (key: 'sensor' | 'twin' | 'plant') => {
    let gap = true,
      path = '';
    let previousTime: number | null = null;
    for (const f of shown) {
      const q = key === 'sensor' ? f.observation.flow : key === 'twin' ? f.twin.flow : f.plant.flow;
      if (q === null) {
        gap = true;
        continue;
      }
      const t = key === 'sensor' ? f.observation.observedAt : f.t;
      if (t < start) continue;
      if (previousTime !== null && (t - previousTime > 1 || t <= previousTime)) gap = true;
      previousTime = t;
      path += `${gap ? 'M' : 'L'}${x(t).toFixed(2)},${y(q).toFixed(2)} `;
      gap = false;
    }
    return path;
  };
  return (
    <div className="chart-wrap">
      <svg viewBox="0 0 395 237" role="img" aria-labelledby={`${title} ${desc}`}>
        <title id={title}>
          {tx(lang, 'Debi: sensör ve ikiz karşılaştırması', 'Flow: sensor and twin comparison')}
        </title>
        <desc id={desc}>
          {tx(
            lang,
            'Yatay eksen simülasyon zamanı (s), düşey eksen debi (m³/h). Eksik ölçümlerde çizgi kesilir. Gecikmiş ölçüm kendi örnekleme zamanında çizilir.',
            'Horizontal axis simulation time (s), vertical axis flow (m³/h). Missing observations break the line. Delayed measurements are plotted at sampling time.',
          )}
        </desc>
        <text x="12" y="18" className="axis">
          m³/h
        </text>
        {[0, 15, 30, 45, 60].map((v) => (
          <g key={v}>
            <line x1="44" x2="370" y1={y(v)} y2={y(v)} className="gridline" />
            <text x="33" y={y(v) + 4} textAnchor="end" className="axis">
              {v}
            </text>
          </g>
        ))}
        {[0, 1, 2, 3, 4].map((v) => (
          <g key={v}>
            <line x1={44 + v * 81.5} x2={44 + v * 81.5} y1="38" y2="194" className="gridline" />
            <text x={44 + v * 81.5} y="212" textAnchor="middle" className="axis">
              {Math.round(start + ((end - start) * v) / 4)}
            </text>
          </g>
        ))}
        {truth && <path d={line('plant')} className="truth-line" />}
        <path d={line('sensor')} className="sensor-line" />
        <path d={line('twin')} className="twin-line" />
        {shown.length === 1 && (
          <>
            <circle cx={x(0)} cy={y(shown[0].observation.flow ?? 0)} r="3" fill="var(--lime)" />
            <circle cx={x(0)} cy={y(shown[0].twin.flow)} r="2" fill="var(--cyan)" />
          </>
        )}
        <text x="210" y="234" textAnchor="middle" className="axis">
          t (s)
        </text>
      </svg>
      <div className="legend">
        <span>
          <i className="lime" />
          {tx(lang, 'Sentetik sensör', 'Synthetic sensor')}
        </span>
        <span>
          <i className="cyan dashed" />
          {tx(lang, 'İkiz tahmini', 'Twin prediction')}
        </span>
        {truth && (
          <span>
            <i className="orange" />
            {tx(lang, 'Simülatör gerçeği', 'Simulator truth')}
          </span>
        )}
      </div>
    </div>
  );
}
