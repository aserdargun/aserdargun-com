import { useId } from 'react';
import type { Language } from '../i18n';
import { text as tx } from '../i18n';
export function ProcessDiagram({ lang }: { lang: Language }) {
  const id = useId();
  return (
    <svg viewBox="0 0 410 190" className="process-diagram" role="img" aria-labelledby={id}>
      <title id={id}>
        {tx(
          lang,
          'Besleme haznesi → P-101 pompası → FT-101 debi sensörü → PT-101 basınç sensörü → hat direnci → dönüş haznesi. Kapalı devre süreç simülasyonu.',
          'Supply tank → P-101 pump → FT-101 flow sensor → PT-101 pressure sensor → resistance → return tank. Closed-loop process simulation.',
        )}
      </title>
      <defs>
        <marker
          id={`${id}-arrow`}
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="5"
          markerHeight="5"
          orient="auto-start-reverse"
        >
          <path d="M0 0L10 5L0 10Z" fill="#c6f36b" />
        </marker>
      </defs>
      <path d="M47 108H81 M125 108H364 M375 123V164H28V122" className="pipe" />
      <path
        d="M131 108H153 M258 108H283 M334 108H351"
        className="flow-path"
        markerEnd={`url(#${id}-arrow)`}
      />
      <path
        d="M14 54H48V123H14Z M362 54H396V123H362Z"
        fill="#141a19"
        stroke="#abb4b1"
        strokeWidth="1.5"
      />
      <path
        d="M16 88Q24 83 32 87T46 87V121H16Z M364 88Q372 83 380 87T394 87V121H364Z"
        fill="#72dadd"
        opacity=".7"
      />
      <circle cx="103" cy="108" r="23" fill="#1c2620" stroke="#c6f36b" strokeWidth="1.8" />
      <path d="M94 97L115 108L94 119Z" fill="none" stroke="#c6f36b" strokeWidth="1.5" />
      <path d="M85 136L91 128H115L121 136Z" fill="none" stroke="#77857e" />
      <path d="M186 108V83 M245 108V83" className="pipe" />
      <circle cx="186" cy="69" r="14" fill="#171d1b" stroke="#8faaa0" />
      <circle cx="245" cy="69" r="14" fill="#171d1b" stroke="#8faaa0" />
      <text x="186" y="73" textAnchor="middle">
        FT
      </text>
      <text x="245" y="73" textAnchor="middle">
        PT
      </text>
      <path d="M300 99L320 117V99L300 117Z" stroke="#a9b6ad" fill="#171d1b" />
      <text x="31" y="34" textAnchor="middle">
        {tx(lang, 'Besleme', 'Supply')}
      </text>
      <text x="379" y="34" textAnchor="middle">
        {tx(lang, 'Dönüş', 'Return')}
      </text>
      <text x="103" y="154" textAnchor="middle">
        P-101
      </text>
      <text x="186" y="42" textAnchor="middle">
        FT-101
      </text>
      <text x="245" y="42" textAnchor="middle">
        PT-101
      </text>
      <text x="310" y="142" textAnchor="middle">
        {tx(lang, 'Direnç', 'Load')}
      </text>
    </svg>
  );
}
