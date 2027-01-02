import { useId } from 'react'
import type { Lang } from './copy'
import { actionText, name, tags } from './copy'
import { angle } from './experiment'
import type { Scene } from './experiment'
import { match, slots } from './policy'
import type { Slot, Step } from './policy'
import projection from './projection.json'

interface Props {
  world: Scene
  step: Step
  lang: Lang
  onMark?: (slot: Slot) => void
}

function Dial({ degrees, lang }: { degrees: number; lang: Lang }) {
  const id = useId()
  return (
    <>
      <defs>
        <radialGradient id={id} cx=".46" cy=".57" r=".58">
          <stop stopColor="#fffcf8" stopOpacity=".9" />
          <stop offset=".88" stopColor="#f2f3fb" stopOpacity=".8" />
          <stop offset="1" stopColor="#75747a" stopOpacity=".62" />
        </radialGradient>
      </defs>
      <circle r="100" fill={'url(#' + id + ')'} />
      <g stroke="#191c22">
        {Array.from({ length: 41 }, (_, i) => (
          <path
            key={i}
            d={i % 5 ? 'M0 -94v7' : 'M0 -94v14'}
            strokeWidth={i % 5 ? 1.2 : 2.5}
            transform={'rotate(' + (-135 + 6.75 * i) + ')'}
          />
        ))}
      </g>
      <g fill="#101215" fontSize="16" fontWeight="720" textAnchor="middle">
        {Array.from({ length: 9 }, (_, i) => {
          const a = ((-135 + 33.75 * i) * Math.PI) / 180
          return (
            <text key={i} x={66 * Math.sin(a)} y={-66 * Math.cos(a) + 5}>
              {(i / 2).toLocaleString(lang)}
            </text>
          )
        })}
        <text y="59">bar</text>
      </g>
      <g transform={'rotate(' + degrees + ')'} className="needle">
        <path d="M0 -90L3 15H-3Z" fill="#bc281b" stroke="#72190e" strokeWidth=".8" />
        <circle r="7" fill="#ba291b" stroke="#88210e" />
        <circle r="2.3" fill="#641c18" />
      </g>
    </>
  )
}

export function CameraView({ world, step, lang, onMark }: Props) {
  const { camera, close, labels } = step.frame
  const { matrix, faces, plates } = projection[camera]
  const focus = close ? faces[slots.indexOf(close.slot)] : null
  const tr = lang === 'tr'
  const cam = camera === 'front' ? (tr ? '01 / ÖN' : '01 / FRONT') : tr ? '02 / YAN' : '02 / SIDE'
  const transform = (p: number[]) => 'matrix(' + [...matrix, ...p].join(' ') + ')'
  const candidate = step.marked ?? match(step)
  return (
    <div className="camera" data-camera={camera} data-focus={close?.slot ?? 'wide'}>
      <div className="lens">
        <div
          className="shot"
          style={{
            transform: focus
              ? 'scale(1.96) translate(' + (50 - focus[0] / 10) + '%,' + (50 - focus[1] / 5.2) + '%)'
              : 'none',
          }}
        >
          <img
            src={import.meta.env.BASE_URL + camera + '.webp'}
            width="2000"
            height="1040"
            alt=""
            draggable="false"
          />
          <svg
            viewBox="0 0 1000 520"
            role="img"
            aria-label={
              (tr ? 'P-101 · Robot kamerası ' : 'P-101 · Robot camera ') + cam + ' · ' + tags(step, lang)
            }
          >
            {slots.map((id, i) => {
              const label = labels[id]
              return (
                <g key={id}>
                  <g transform={transform(faces[i])}>
                    <Dial degrees={angle(world, id)} lang={lang} />
                    {candidate === id && !close && (
                      <g className="reticle" fill="none" stroke="#c8ff36" strokeWidth="5">
                        {step.marked ? (
                          <circle r="114" />
                        ) : (
                          [0, 90, 180, 270].map((r) => (
                            <path key={r} transform={'rotate(' + r + ')'} d="M-78 -111h-25q-8 0 -8 8v25" />
                          ))
                        )}
                      </g>
                    )}
                  </g>
                  {!close && (
                    <g transform={transform(plates[i])}>
                      <text
                        fill="white"
                        textAnchor="middle"
                        fontSize={label === 'discharge' && !tr ? 17 : 20}
                        fontWeight="700"
                        y="7"
                      >
                        {id + '  ' + (label ? name(label, lang).toLocaleUpperCase(lang) : ' — —')}
                      </text>
                    </g>
                  )}
                </g>
              )
            })}
          </svg>
          {onMark &&
            !close &&
            slots.map((id, i) => (
              <button
                type="button"
                className="hit"
                key={id}
                aria-label={
                  actionText({ kind: 'mark', slot: id }, lang) +
                  (labels[id] ? ' · ' + name(labels[id], lang) : '')
                }
                aria-pressed={step.marked === id}
                style={{
                  left: faces[i][0] / 10 + '%',
                  top: faces[i][1] / 5.2 + '%',
                  width: matrix[0] * 22 + '%',
                }}
                onClick={() => onMark(id)}
              />
            ))}
        </div>
      </div>
      <div className="hud" aria-hidden="true">
        <span>
          <i />
          CAM {cam}
        </span>
        <span>{close ? close.slot + ' · 1.96×' : '1.0×'}</span>
      </div>
    </div>
  )
}
